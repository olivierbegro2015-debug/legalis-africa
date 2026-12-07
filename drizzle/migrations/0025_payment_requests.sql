CREATE TABLE public.payment_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mission_id uuid NOT NULL REFERENCES public.missions(id),
  user_id uuid NOT NULL,
  amount integer NOT NULL CHECK (amount >= 100 AND amount % 5 = 0),
  currency text NOT NULL DEFAULT 'XOF' CHECK (currency = 'XOF'),
  label text NOT NULL CHECK (char_length(btrim(label)) BETWEEN 3 AND 180),
  status text NOT NULL DEFAULT 'demandé' CHECK (status IN ('demandé', 'payé', 'annulé')),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz,
  paid_via text CHECK (paid_via IN ('cinetpay', 'wave')),
  cancelled_at timestamptz
);
CREATE INDEX payment_requests_mission_idx ON public.payment_requests (mission_id);
CREATE INDEX payment_requests_user_idx ON public.payment_requests (user_id, created_at);
REVOKE ALL ON public.payment_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.payment_requests TO authenticated;
GRANT ALL ON public.payment_requests TO service_role;
ALTER TABLE public.payment_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clients read their own payment requests" ON public.payment_requests
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Reviewers read all payment requests" ON public.payment_requests
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'reviewer'));

CREATE TABLE public.payment_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_request_id uuid NOT NULL REFERENCES public.payment_requests(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('cinetpay', 'wave')),
  provider_ref text,
  status text NOT NULL DEFAULT 'ouverte' CHECK (status IN ('ouverte', 'réussie', 'échouée')),
  created_at timestamptz NOT NULL DEFAULT now(),
  checked_at timestamptz
);
CREATE INDEX payment_attempts_request_idx ON public.payment_attempts (payment_request_id);
CREATE INDEX payment_attempts_provider_ref_idx ON public.payment_attempts (provider, provider_ref);
REVOKE ALL ON public.payment_attempts FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.payment_attempts TO service_role;
ALTER TABLE public.payment_attempts ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.request_payment(_mission_id uuid, _amount integer, _label text)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _owner uuid; _id uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'reviewer') THEN
    RAISE EXCEPTION 'reviewer only';
  END IF;
  SELECT user_id INTO _owner FROM public.missions WHERE id = _mission_id;
  IF _owner IS NULL THEN RAISE EXCEPTION 'mission not found'; END IF;
  IF EXISTS (SELECT 1 FROM public.payment_requests WHERE mission_id = _mission_id AND status = 'demandé') THEN
    RAISE EXCEPTION 'payment already requested';
  END IF;
  INSERT INTO public.payment_requests (mission_id, user_id, amount, label, created_by)
  VALUES (_mission_id, _owner, _amount, btrim(_label), auth.uid()) RETURNING id INTO _id;
  RETURN _id;
END; $$;
REVOKE ALL ON FUNCTION public.request_payment(uuid, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_payment(uuid, integer, text) TO authenticated, service_role;

CREATE FUNCTION public.cancel_payment_request(_id uuid)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _done integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'reviewer') THEN
    RAISE EXCEPTION 'reviewer only';
  END IF;
  UPDATE public.payment_requests SET status = 'annulé', cancelled_at = now()
  WHERE id = _id AND status = 'demandé';
  GET DIAGNOSTICS _done = ROW_COUNT;
  RETURN _done = 1;
END; $$;
REVOKE ALL ON FUNCTION public.cancel_payment_request(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_payment_request(uuid) TO authenticated, service_role;

CREATE UNIQUE INDEX payment_requests_one_open_per_mission ON public.payment_requests (mission_id) WHERE status = 'demandé';