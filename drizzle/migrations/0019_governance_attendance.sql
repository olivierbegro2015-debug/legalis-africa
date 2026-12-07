CREATE TABLE public.governance_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  decision_id uuid NOT NULL REFERENCES public.governance_decisions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  position integer NOT NULL CHECK (position BETWEEN 0 AND 199),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 180),
  capacity text NOT NULL DEFAULT '' CHECK (char_length(capacity) <= 120),
  shares bigint CHECK (shares IS NULL OR shares >= 0),
  presence text NOT NULL DEFAULT 'Présent' CHECK (presence IN ('Présent', 'Représenté', 'Absent')),
  proxy text NOT NULL DEFAULT '' CHECK (char_length(proxy) <= 180),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX governance_attendance_decision_id_idx ON public.governance_attendance (decision_id);
REVOKE ALL ON public.governance_attendance FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.governance_attendance TO authenticated;
GRANT ALL ON public.governance_attendance TO service_role;
ALTER TABLE public.governance_attendance ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clients read own attendance" ON public.governance_attendance FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Clients add attendance to own decisions" ON public.governance_attendance FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.governance_decisions d WHERE d.id = decision_id AND d.user_id = auth.uid())
  );
CREATE POLICY "Clients delete own attendance" ON public.governance_attendance FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Reviewers read attendance" ON public.governance_attendance FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'reviewer'));

-- Replaces a meeting's whole sheet in one step, as the caller: row-level rules still decide what they may touch.
CREATE FUNCTION public.save_attendance(_decision_id uuid, _entries jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.governance_decisions WHERE id = _decision_id AND user_id = auth.uid()) THEN
    RAISE EXCEPTION 'decision not found';
  END IF;
  IF jsonb_typeof(_entries) <> 'array' OR jsonb_array_length(_entries) > 100 THEN
    RAISE EXCEPTION 'invalid attendance sheet';
  END IF;
  DELETE FROM public.governance_attendance WHERE decision_id = _decision_id AND user_id = auth.uid();
  INSERT INTO public.governance_attendance (decision_id, user_id, position, name, capacity, shares, presence, proxy)
  SELECT _decision_id, auth.uid(), (e.ord - 1)::integer, e.value->>'name', coalesce(e.value->>'capacity', ''),
         nullif(e.value->>'shares', '')::bigint, e.value->>'presence', coalesce(e.value->>'proxy', '')
  FROM jsonb_array_elements(_entries) WITH ORDINALITY AS e(value, ord);
END;
$$;
REVOKE ALL ON FUNCTION public.save_attendance(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_attendance(uuid, jsonb) TO authenticated, service_role;