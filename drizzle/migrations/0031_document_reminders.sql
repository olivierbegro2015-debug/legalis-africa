CREATE TABLE public.document_reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  control_id uuid NOT NULL REFERENCES public.monthly_controls(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  step smallint NOT NULL CHECK (step BETWEEN 1 AND 3),
  sent_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (control_id, step)
);
CREATE INDEX document_reminders_user_idx ON public.document_reminders (user_id, sent_at);

REVOKE ALL ON public.document_reminders FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.document_reminders TO authenticated;
GRANT ALL ON public.document_reminders TO service_role;

ALTER TABLE public.document_reminders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Reviewers read document reminders" ON public.document_reminders
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'reviewer'::public.app_role));