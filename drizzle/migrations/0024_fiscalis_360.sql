CREATE TABLE public.fiscal_obligations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  company text NOT NULL DEFAULT '',
  kind text NOT NULL,
  periodicity text NOT NULL CHECK (periodicity IN ('Mensuelle', 'Trimestrielle', 'Annuelle')),
  due_day integer NOT NULL CHECK (due_day BETWEEN 1 AND 28),
  due_month integer NOT NULL DEFAULT 1 CHECK (due_month BETWEEN 1 AND 12),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX fiscal_obligations_user_id_idx ON public.fiscal_obligations (user_id);

CREATE TABLE public.fiscal_filings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  obligation_id uuid NOT NULL REFERENCES public.fiscal_obligations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  due_date date NOT NULL,
  declared_on date NOT NULL,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (obligation_id, due_date),
  CHECK ((reviewed_by IS NULL) = (reviewed_at IS NULL))
);
CREATE INDEX fiscal_filings_user_id_idx ON public.fiscal_filings (user_id);

REVOKE ALL ON public.fiscal_obligations FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON public.fiscal_obligations TO authenticated;
GRANT INSERT (user_id, company, kind, periodicity, due_day, due_month) ON public.fiscal_obligations TO authenticated;
GRANT UPDATE (company, kind, periodicity, due_day, due_month, updated_at) ON public.fiscal_obligations TO authenticated;
GRANT ALL ON public.fiscal_obligations TO service_role;
ALTER TABLE public.fiscal_obligations ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.fiscal_filings FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON public.fiscal_filings TO authenticated;
GRANT INSERT (obligation_id, user_id, due_date, declared_on) ON public.fiscal_filings TO authenticated;
GRANT ALL ON public.fiscal_filings TO service_role;
ALTER TABLE public.fiscal_filings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Clients read own fiscal obligations" ON public.fiscal_obligations FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Reviewers read fiscal obligations" ON public.fiscal_obligations FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'reviewer'));
CREATE POLICY "Clients add own fiscal obligations" ON public.fiscal_obligations FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Clients edit own fiscal obligations" ON public.fiscal_obligations FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
-- A deadline the firm has verified is part of its follow-up: the obligation then stays on file.
CREATE POLICY "Clients remove own unverified fiscal obligations" ON public.fiscal_obligations FOR DELETE TO authenticated
  USING (user_id = auth.uid() AND NOT EXISTS (SELECT 1 FROM public.fiscal_filings f WHERE f.obligation_id = fiscal_obligations.id AND f.reviewed_at IS NOT NULL));

CREATE POLICY "Clients read own fiscal filings" ON public.fiscal_filings FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Reviewers read fiscal filings" ON public.fiscal_filings FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'reviewer'));
CREATE POLICY "Clients declare own fiscal filings" ON public.fiscal_filings FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.fiscal_obligations o WHERE o.id = obligation_id AND o.user_id = auth.uid()));
CREATE POLICY "Clients withdraw own unverified fiscal filings" ON public.fiscal_filings FOR DELETE TO authenticated
  USING (user_id = auth.uid() AND reviewed_at IS NULL);

-- Only the firm marks a declaration as verified; the caller's own role is checked, and the mark is set once.
CREATE FUNCTION public.review_fiscal_filing(_filing_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'reviewer') THEN RETURN false; END IF;
  UPDATE public.fiscal_filings SET reviewed_by = auth.uid(), reviewed_at = now()
  WHERE id = _filing_id AND reviewed_at IS NULL;
  RETURN FOUND;
END; $$;
REVOKE ALL ON FUNCTION public.review_fiscal_filing(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_fiscal_filing(uuid) TO authenticated, service_role;

-- Opens the caller's FISCALIS 360 folder once: a request folder that carries the tax documents and messages.
CREATE FUNCTION public.open_fiscal_folder(_company text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE _user uuid := auth.uid(); _mission uuid;
BEGIN
  IF _user IS NULL THEN RETURN NULL; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('fiscal_folder:' || _user::text));
  SELECT id INTO _mission FROM public.missions WHERE user_id = _user AND service_slug = 'fiscalis-360' ORDER BY created_at LIMIT 1;
  IF _mission IS NOT NULL THEN RETURN _mission; END IF;
  INSERT INTO public.missions (user_id, service_slug, title, company, description, status)
  VALUES (_user, 'fiscalis-360', 'FISCALIS 360 — pièces fiscales', left(coalesce(_company, ''), 180),
          'Dossier fiscal permanent : déposez ici vos déclarations, quittances et justificatifs fiscaux, et échangez avec le cabinet.', 'en cours')
  RETURNING id INTO _mission;
  RETURN _mission;
END; $$;
REVOKE ALL ON FUNCTION public.open_fiscal_folder(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.open_fiscal_folder(text) TO authenticated, service_role;