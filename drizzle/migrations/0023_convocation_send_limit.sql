CREATE TABLE public.convocation_sends (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 decision_id uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX convocation_sends_user_created_idx ON public.convocation_sends (user_id, created_at);
CREATE INDEX convocation_sends_decision_idx ON public.convocation_sends (decision_id);
REVOKE ALL ON public.convocation_sends FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.convocation_sends TO service_role;
ALTER TABLE public.convocation_sends ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.record_convocation_send(_user_id uuid, _decision_id uuid)
RETURNS TABLE (send_id uuid, meeting_count integer, day_count integer)
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE _id uuid;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('convocation_send:' || _user_id::text, 0));
 INSERT INTO public.convocation_sends (user_id, decision_id) VALUES (_user_id, _decision_id) RETURNING id INTO _id;
 RETURN QUERY SELECT _id,
  (SELECT count(*)::integer FROM public.convocation_sends s WHERE s.user_id = _user_id AND s.decision_id = _decision_id),
  (SELECT count(*)::integer FROM public.convocation_sends s WHERE s.user_id = _user_id AND s.created_at > now() - interval '24 hours');
END; $$;
REVOKE ALL ON FUNCTION public.record_convocation_send(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_convocation_send(uuid, uuid) TO service_role;