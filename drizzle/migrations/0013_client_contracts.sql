CREATE TABLE public.client_contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  company text NOT NULL DEFAULT '',
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 180),
  counterparty text NOT NULL DEFAULT '',
  kind text NOT NULL,
  start_date date,
  end_date date,
  notice_days integer NOT NULL DEFAULT 90 CHECK (notice_days BETWEEN 0 AND 730),
  auto_renewal boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX client_contracts_user_id_idx ON public.client_contracts (user_id);
GRANT SELECT, INSERT, DELETE ON public.client_contracts TO authenticated;
GRANT UPDATE (company, title, counterparty, kind, start_date, end_date, notice_days, auto_renewal, updated_at) ON public.client_contracts TO authenticated;
GRANT ALL ON public.client_contracts TO service_role;
ALTER TABLE public.client_contracts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clients read own contracts" ON public.client_contracts FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Clients add own contracts" ON public.client_contracts FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Clients update own contracts" ON public.client_contracts FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Clients delete own contracts" ON public.client_contracts FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Reviewers read contracts" ON public.client_contracts FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'reviewer'));