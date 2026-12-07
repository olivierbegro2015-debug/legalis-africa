CREATE TABLE public.legal_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  company text NOT NULL CHECK (char_length(company) BETWEEN 1 AND 180),
  legal_form text NOT NULL,
  share_capital bigint CHECK (share_capital IS NULL OR share_capital >= 0),
  rccm text NOT NULL DEFAULT '',
  manager text NOT NULL DEFAULT '',
  fiscal_year_end_month integer NOT NULL DEFAULT 12 CHECK (fiscal_year_end_month BETWEEN 1 AND 12),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, company)
);
GRANT SELECT, INSERT ON public.legal_files TO authenticated;
GRANT UPDATE (company, legal_form, share_capital, rccm, manager, fiscal_year_end_month, updated_at) ON public.legal_files TO authenticated;
GRANT ALL ON public.legal_files TO service_role;
ALTER TABLE public.legal_files ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clients read own legal files" ON public.legal_files FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Clients create own legal files" ON public.legal_files FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Clients update own legal files" ON public.legal_files FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Reviewers read legal files" ON public.legal_files FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'reviewer'));