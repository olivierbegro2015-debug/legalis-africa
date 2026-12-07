CREATE TABLE public.time_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mission_id uuid NOT NULL REFERENCES public.missions(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('assistant-administratif','assistant-comptable','comptable-confirme','juriste-junior','juriste-senior','fiscaliste-senior','consultant-expert','gerant','traitement-automatise')),
  minutes integer NOT NULL CHECK (minutes BETWEEN 5 AND 6000),
  worked_on date NOT NULL DEFAULT CURRENT_DATE,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX time_entries_mission_idx ON public.time_entries (mission_id);

REVOKE ALL ON public.time_entries FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.time_entries TO authenticated;
GRANT ALL ON public.time_entries TO service_role;

ALTER TABLE public.time_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Reviewers read time entries" ON public.time_entries
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'reviewer'::public.app_role));

CREATE POLICY "Reviewers record their own time" ON public.time_entries
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'reviewer'::public.app_role) AND created_by = auth.uid());

CREATE POLICY "Reviewers remove their own time" ON public.time_entries
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'reviewer'::public.app_role) AND created_by = auth.uid());