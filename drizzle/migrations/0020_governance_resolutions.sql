CREATE TABLE public.governance_resolutions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 decision_id uuid NOT NULL REFERENCES public.governance_decisions(id) ON DELETE CASCADE,
 user_id uuid NOT NULL DEFAULT auth.uid(),
 position integer NOT NULL CHECK (position BETWEEN 0 AND 99),
 title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 180),
 body text NOT NULL DEFAULT '' CHECK (char_length(body) <= 5000),
 votes_for bigint CHECK (votes_for BETWEEN 0 AND 1000000000000),
 votes_against bigint CHECK (votes_against BETWEEN 0 AND 1000000000000),
 abstentions bigint CHECK (abstentions BETWEEN 0 AND 1000000000000),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (decision_id, position)
);
REVOKE ALL ON public.governance_resolutions FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.governance_resolutions TO authenticated;
GRANT ALL ON public.governance_resolutions TO service_role;
ALTER TABLE public.governance_resolutions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read resolutions" ON public.governance_resolutions FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Owners add resolutions to own decisions" ON public.governance_resolutions FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.governance_decisions d WHERE d.id = decision_id AND d.user_id = auth.uid()));
CREATE POLICY "Owners remove own resolutions" ON public.governance_resolutions FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Reviewers read resolutions" ON public.governance_resolutions FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'reviewer'));
CREATE FUNCTION public.save_resolutions(_decision_id uuid, _entries jsonb) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
 PERFORM 1 FROM public.governance_decisions WHERE id = _decision_id AND user_id = auth.uid() FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'decision not found'; END IF;
 IF _entries IS NULL OR jsonb_typeof(_entries) <> 'array' OR jsonb_array_length(_entries) > 100 THEN RAISE EXCEPTION 'invalid resolutions'; END IF;
 DELETE FROM public.governance_resolutions WHERE decision_id = _decision_id AND user_id = auth.uid();
 INSERT INTO public.governance_resolutions(decision_id, user_id, position, title, body, votes_for, votes_against, abstentions)
 SELECT _decision_id, auth.uid(), (e.ord - 1)::integer, e.value->>'title', coalesce(e.value->>'body', ''), nullif(e.value->>'votes_for', '')::bigint, nullif(e.value->>'votes_against', '')::bigint, nullif(e.value->>'abstentions', '')::bigint
 FROM jsonb_array_elements(_entries) WITH ORDINALITY AS e(value, ord);
END; $$;
REVOKE ALL ON FUNCTION public.save_resolutions(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_resolutions(uuid, jsonb) TO authenticated, service_role;