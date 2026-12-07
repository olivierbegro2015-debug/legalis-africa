CREATE TABLE public.governance_decisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  company text NOT NULL DEFAULT '' CHECK (char_length(company) <= 180),
  kind text NOT NULL CHECK (char_length(kind) BETWEEN 1 AND 80),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 180),
  decision_date date NOT NULL,
  minutes_done boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX governance_decisions_user_id_idx ON public.governance_decisions (user_id);
REVOKE ALL ON public.governance_decisions FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.governance_decisions TO authenticated;
GRANT UPDATE (company, kind, title, decision_date, minutes_done, updated_at) ON public.governance_decisions TO authenticated;
GRANT ALL ON public.governance_decisions TO service_role;
ALTER TABLE public.governance_decisions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clients read own decisions" ON public.governance_decisions FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Clients add own decisions" ON public.governance_decisions FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Clients update own decisions" ON public.governance_decisions FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Clients delete own decisions" ON public.governance_decisions FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Reviewers read decisions" ON public.governance_decisions FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'reviewer'));