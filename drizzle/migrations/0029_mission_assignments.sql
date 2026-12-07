CREATE TABLE public.mission_assignments (
  mission_id uuid PRIMARY KEY REFERENCES public.missions(id) ON DELETE CASCADE,
  assignee uuid NOT NULL,
  assigned_by uuid,
  assigned_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX mission_assignments_assignee_idx ON public.mission_assignments (assignee);

REVOKE ALL ON public.mission_assignments FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mission_assignments TO authenticated;
GRANT ALL ON public.mission_assignments TO service_role;

ALTER TABLE public.mission_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Reviewers read assignments" ON public.mission_assignments
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'reviewer'::public.app_role));

CREATE POLICY "Reviewers take a mission for themselves" ON public.mission_assignments
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'reviewer'::public.app_role) AND assignee = auth.uid() AND assigned_by = auth.uid());

CREATE POLICY "Reviewers take over a mission for themselves" ON public.mission_assignments
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'reviewer'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'reviewer'::public.app_role) AND assignee = auth.uid() AND assigned_by = auth.uid());

CREATE POLICY "Reviewers release their own mission" ON public.mission_assignments
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'reviewer'::public.app_role) AND assignee = auth.uid());

-- With a single habilitated person, every new request goes to them; never blocks saving the request.
CREATE OR REPLACE FUNCTION public.auto_assign_mission()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _count integer;
  _only uuid;
BEGIN
  BEGIN
    SELECT count(*), (array_agg(user_id))[1] INTO _count, _only
    FROM (SELECT DISTINCT user_id FROM public.user_roles WHERE role = 'reviewer'::public.app_role) r;
    IF _count = 1 THEN
      INSERT INTO public.mission_assignments (mission_id, assignee, assigned_by)
      VALUES (NEW.id, _only, NULL)
      ON CONFLICT (mission_id) DO NOTHING;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.auto_assign_mission() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER missions_auto_assign
  AFTER INSERT ON public.missions
  FOR EACH ROW EXECUTE FUNCTION public.auto_assign_mission();