CREATE TABLE public.monthly_followups (
  user_id uuid PRIMARY KEY,
  company text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  started_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.monthly_followups TO authenticated;
GRANT UPDATE (active) ON public.monthly_followups TO authenticated;
GRANT ALL ON public.monthly_followups TO service_role;
ALTER TABLE public.monthly_followups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clients read own follow-up" ON public.monthly_followups FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Reviewers read follow-ups" ON public.monthly_followups FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'reviewer'));
CREATE POLICY "Reviewers stop or resume follow-ups" ON public.monthly_followups FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'reviewer')) WITH CHECK (public.has_role(auth.uid(), 'reviewer'));

CREATE TABLE public.monthly_controls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  mission_id uuid NOT NULL REFERENCES public.missions(id),
  company text NOT NULL DEFAULT '',
  period date NOT NULL,
  status text NOT NULL DEFAULT 'ouvert' CHECK (status IN ('ouvert', 'rapport publié')),
  report text NOT NULL DEFAULT '',
  validated_by uuid,
  validated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, period)
);
CREATE INDEX monthly_controls_mission_id_idx ON public.monthly_controls (mission_id);
GRANT SELECT ON public.monthly_controls TO authenticated;
GRANT UPDATE (status, report, validated_by, validated_at) ON public.monthly_controls TO authenticated;
GRANT ALL ON public.monthly_controls TO service_role;
ALTER TABLE public.monthly_controls ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clients read own monthly controls" ON public.monthly_controls FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Reviewers read monthly controls" ON public.monthly_controls FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'reviewer'));
CREATE POLICY "Reviewers publish monthly reports" ON public.monthly_controls FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'reviewer')) WITH CHECK (public.has_role(auth.uid(), 'reviewer') AND validated_by = auth.uid());

CREATE TABLE public.monthly_control_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  control_id uuid NOT NULL REFERENCES public.monthly_controls(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0,
  domain text NOT NULL,
  label text NOT NULL,
  status text NOT NULL DEFAULT 'attendu' CHECK (status IN ('attendu', 'reçu', 'manquant', 'anomalie')),
  note text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX monthly_control_items_control_id_idx ON public.monthly_control_items (control_id);
GRANT SELECT ON public.monthly_control_items TO authenticated;
GRANT UPDATE (status, note, updated_at) ON public.monthly_control_items TO authenticated;
GRANT ALL ON public.monthly_control_items TO service_role;
ALTER TABLE public.monthly_control_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clients read own control items" ON public.monthly_control_items FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.monthly_controls c WHERE c.id = monthly_control_items.control_id AND c.user_id = auth.uid()));
CREATE POLICY "Reviewers read control items" ON public.monthly_control_items FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'reviewer'));
CREATE POLICY "Reviewers check control items" ON public.monthly_control_items FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'reviewer')) WITH CHECK (public.has_role(auth.uid(), 'reviewer'));

-- Opens one client's campaign for a month, once: its request folder (for the documents and messages) and the expected pieces.
CREATE FUNCTION public.open_monthly_control_for(_user_id uuid, _company text, _period date)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE _mission uuid; _control uuid;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext(_user_id::text || _period::text));
  IF EXISTS (SELECT 1 FROM public.monthly_controls WHERE user_id = _user_id AND period = _period) THEN RETURN; END IF;
  INSERT INTO public.missions (user_id, service_slug, title, company, description, status)
  VALUES (_user_id, 'controle-mensuel', 'Contrôle mensuel — ' || to_char(_period, 'MM/YYYY'), _company,
          'Campagne mensuelle de contrôle : déposez ici les pièces du mois demandées par le cabinet.', 'pièces attendues')
  RETURNING id INTO _mission;
  INSERT INTO public.monthly_controls (user_id, mission_id, company, period) VALUES (_user_id, _mission, _company, _period) RETURNING id INTO _control;
  INSERT INTO public.monthly_control_items (control_id, position, domain, label) VALUES
    (_control, 1, 'Comptabilité', 'Factures de ventes et d’achats du mois'),
    (_control, 2, 'Comptabilité', 'Relevés bancaires du mois'),
    (_control, 3, 'Fiscalité', 'Déclarations et justificatifs fiscaux du mois'),
    (_control, 4, 'Social & RH', 'États de paie et mouvements du personnel'),
    (_control, 5, 'Juridique', 'Décisions sociales et contrats signés dans le mois'),
    (_control, 6, 'Administration', 'Documents administratifs arrivant à échéance');
END; $$;
REVOKE ALL ON FUNCTION public.open_monthly_control_for(uuid, text, date) FROM PUBLIC, anon, authenticated;

-- Opens the current month's campaign where it is missing: for every followed client when the firm asks, for the caller alone otherwise.
CREATE FUNCTION public.ensure_monthly_controls()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE _f record; _period date := date_trunc('month', now())::date; _firm boolean;
BEGIN
  IF auth.uid() IS NULL THEN RETURN; END IF;
  _firm := public.has_role(auth.uid(), 'reviewer');
  FOR _f IN SELECT user_id, company FROM public.monthly_followups WHERE active AND (_firm OR user_id = auth.uid()) LOOP
    PERFORM public.open_monthly_control_for(_f.user_id, _f.company, _period);
  END LOOP;
END; $$;
REVOKE ALL ON FUNCTION public.ensure_monthly_controls() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ensure_monthly_controls() TO authenticated;

-- The firm puts the client behind one request under monthly follow-up and opens this month's campaign.
CREATE FUNCTION public.start_monthly_followup(_mission_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE _user uuid; _company text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'reviewer') THEN RAISE EXCEPTION 'not allowed'; END IF;
  SELECT user_id, company INTO _user, _company FROM public.missions WHERE id = _mission_id;
  IF _user IS NULL THEN RAISE EXCEPTION 'unknown request'; END IF;
  INSERT INTO public.monthly_followups (user_id, company, started_by) VALUES (_user, _company, auth.uid())
  ON CONFLICT (user_id) DO UPDATE SET active = true, company = EXCLUDED.company;
  PERFORM public.open_monthly_control_for(_user, _company, date_trunc('month', now())::date);
END; $$;
REVOKE ALL ON FUNCTION public.start_monthly_followup(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_monthly_followup(uuid) TO authenticated;