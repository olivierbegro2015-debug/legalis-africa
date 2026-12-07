CREATE TABLE public.prospects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company text NOT NULL CHECK (char_length(company) BETWEEN 1 AND 160),
  contact_name text NOT NULL DEFAULT '' CHECK (char_length(contact_name) <= 160),
  phone text NOT NULL DEFAULT '' CHECK (char_length(phone) <= 40),
  email text NOT NULL DEFAULT '' CHECK (char_length(email) <= 200),
  source text NOT NULL DEFAULT '' CHECK (char_length(source) <= 120),
  need text NOT NULL DEFAULT '' CHECK (char_length(need) <= 1000),
  status text NOT NULL DEFAULT 'nouveau' CHECK (status IN ('nouveau','contacté','rendez-vous','proposition envoyée','gagné','perdu')),
  next_action text NOT NULL DEFAULT '' CHECK (char_length(next_action) <= 300),
  next_action_on date,
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 2000),
  created_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX prospects_status_idx ON public.prospects (status, next_action_on);

REVOKE ALL ON public.prospects FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.prospects TO authenticated;
GRANT ALL ON public.prospects TO service_role;

ALTER TABLE public.prospects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Reviewers read prospects" ON public.prospects
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'reviewer'::public.app_role));

CREATE POLICY "Reviewers add prospects" ON public.prospects
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'reviewer'::public.app_role) AND created_by = auth.uid());

CREATE POLICY "Reviewers update prospects" ON public.prospects
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'reviewer'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'reviewer'::public.app_role));