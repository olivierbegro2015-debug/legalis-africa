CREATE TABLE public.contract_signatures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES public.contract_documents(id) ON DELETE RESTRICT,
  contract_id uuid NOT NULL REFERENCES public.client_contracts(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL,
  signer_name text NOT NULL CHECK (char_length(signer_name) BETWEEN 3 AND 120),
  signer_capacity text NOT NULL DEFAULT '' CHECK (char_length(signer_capacity) <= 120),
  statement text NOT NULL CHECK (char_length(statement) BETWEEN 20 AND 1000),
  document_sha256 text NOT NULL CHECK (document_sha256 ~ '^[0-9a-f]{64}$'),
  signed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (document_id, user_id)
);
CREATE INDEX contract_signatures_contract_id_idx ON public.contract_signatures (contract_id);
-- Read-only for signed-in users: a signature is written only by the server after explicit confirmation.
REVOKE ALL ON public.contract_signatures FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.contract_signatures TO authenticated;
GRANT ALL ON public.contract_signatures TO service_role;
ALTER TABLE public.contract_signatures ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clients read signatures of own contracts" ON public.contract_signatures FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.client_contracts c WHERE c.id = contract_signatures.contract_id AND c.user_id = auth.uid()));
CREATE POLICY "Reviewers read signatures" ON public.contract_signatures FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'reviewer'));