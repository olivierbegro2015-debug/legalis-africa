CREATE TABLE public.contract_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL REFERENCES public.client_contracts(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  file_name text NOT NULL CHECK (char_length(file_name) BETWEEN 1 AND 200),
  storage_path text NOT NULL UNIQUE,
  size_bytes integer NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 10485760),
  content_type text NOT NULL CHECK (content_type IN ('application/pdf', 'image/jpeg', 'image/png')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX contract_documents_contract_id_idx ON public.contract_documents (contract_id);
-- Append-only at the grant level: no UPDATE or DELETE for signed-in users, nothing for visitors.
GRANT SELECT, INSERT ON public.contract_documents TO authenticated;
GRANT ALL ON public.contract_documents TO service_role;
ALTER TABLE public.contract_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clients read signed copies of own contracts" ON public.contract_documents FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.client_contracts c WHERE c.id = contract_documents.contract_id AND c.user_id = auth.uid()));
CREATE POLICY "Clients add signed copies to own contracts" ON public.contract_documents FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND storage_path LIKE (auth.uid()::text || '/' || contract_id::text || '/%')
    AND EXISTS (SELECT 1 FROM public.client_contracts c WHERE c.id = contract_documents.contract_id AND c.user_id = auth.uid())
  );
CREATE POLICY "Reviewers read signed copies" ON public.contract_documents FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'reviewer'));

CREATE POLICY "Clients upload signed contracts in own folder" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'contract-documents' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Clients open own signed contracts" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'contract-documents' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Reviewers open signed contracts" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'contract-documents' AND public.has_role(auth.uid(), 'reviewer'));