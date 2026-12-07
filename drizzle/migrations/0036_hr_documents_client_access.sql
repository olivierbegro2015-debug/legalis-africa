ALTER TABLE public.hr_employees
  ADD COLUMN client_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;
CREATE INDEX hr_employees_client ON public.hr_employees (client_id);
GRANT UPDATE (client_id) ON public.hr_employees TO authenticated;

CREATE POLICY "Clients read own employees" ON public.hr_employees
  FOR SELECT TO authenticated USING (client_id = auth.uid());

CREATE POLICY "Clients read own employee documents" ON public.hr_documents
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.hr_employees e WHERE e.id = employee_id AND e.client_id = auth.uid())
  );

CREATE POLICY "Clients open own employee documents" ON storage.objects
  FOR SELECT TO authenticated USING (
    bucket_id = 'hr-documents'
    AND EXISTS (
      SELECT 1 FROM public.hr_employees e
      WHERE e.id::text = (storage.foldername(name))[1] AND e.client_id = auth.uid()
    )
  );

-- The firm picks the client company an employee belongs to.
CREATE POLICY "Reviewers read client companies" ON public.client_companies
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'reviewer'::public.app_role));

CREATE OR REPLACE FUNCTION public.log_hr_document() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  _company text;
  _client uuid;
BEGIN
  SELECT e.company, e.client_id INTO _company, _client FROM public.hr_employees e WHERE e.id = NEW.employee_id;
  PERFORM public.write_audit(
    coalesce(auth.uid(), NEW.uploaded_by), 'hr.document_added', 'hr_document', NEW.id, _client, _company, NEW.category
  );
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.log_hr_document() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.log_hr_document_opened(_document_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  _uid uuid := auth.uid();
  _ctx text;
  _category text;
  _client uuid;
BEGIN
  IF _uid IS NULL THEN RETURN; END IF;
  SELECT e.company, d.category, e.client_id INTO _ctx, _category, _client
  FROM public.hr_documents d JOIN public.hr_employees e ON e.id = d.employee_id
  WHERE d.id = _document_id;
  IF NOT FOUND THEN RETURN; END IF;
  -- Only someone who may read the document can leave a trace about it.
  IF _uid IS DISTINCT FROM _client AND NOT public.has_role(_uid, 'reviewer'::public.app_role) THEN RETURN; END IF;
  PERFORM public.write_audit(_uid, 'hr.document_opened', 'hr_document', _document_id, _client, _ctx, _category);
END $$;
REVOKE EXECUTE ON FUNCTION public.log_hr_document_opened(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_hr_document_opened(uuid) TO authenticated, service_role;