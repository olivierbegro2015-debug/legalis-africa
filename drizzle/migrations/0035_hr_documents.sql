CREATE TABLE public.hr_employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company text NOT NULL CHECK (char_length(btrim(company)) BETWEEN 1 AND 180),
  full_name text NOT NULL CHECK (char_length(btrim(full_name)) BETWEEN 1 AND 180),
  position text NOT NULL DEFAULT '' CHECK (char_length(position) <= 180),
  created_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.hr_employees FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.hr_employees TO authenticated;
GRANT UPDATE (company, full_name, position, updated_at) ON public.hr_employees TO authenticated;
GRANT ALL ON public.hr_employees TO service_role;
ALTER TABLE public.hr_employees ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Reviewers read employees" ON public.hr_employees
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'reviewer'::public.app_role));
CREATE POLICY "Reviewers add employees" ON public.hr_employees
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'reviewer'::public.app_role) AND created_by = auth.uid());
CREATE POLICY "Reviewers correct employees" ON public.hr_employees
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'reviewer'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'reviewer'::public.app_role));

CREATE TABLE public.hr_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.hr_employees(id),
  category text NOT NULL CHECK (char_length(category) BETWEEN 1 AND 80),
  label text NOT NULL DEFAULT '' CHECK (char_length(label) <= 160),
  file_name text NOT NULL CHECK (char_length(file_name) BETWEEN 1 AND 200),
  storage_path text NOT NULL UNIQUE,
  size_bytes integer NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 10485760),
  content_type text NOT NULL,
  uploaded_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX hr_documents_employee ON public.hr_documents (employee_id, created_at DESC);
REVOKE ALL ON public.hr_documents FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.hr_documents TO authenticated;
GRANT ALL ON public.hr_documents TO service_role;
ALTER TABLE public.hr_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Reviewers read employee documents" ON public.hr_documents
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'reviewer'::public.app_role));
CREATE POLICY "Reviewers add employee documents" ON public.hr_documents
  FOR INSERT TO authenticated WITH CHECK (
    public.has_role(auth.uid(), 'reviewer'::public.app_role)
    AND uploaded_by = auth.uid()
    AND storage_path LIKE employee_id::text || '/%'
  );

-- Private files: the firm alone places and opens them; nothing is replaced or removed.
CREATE POLICY "Reviewers open employee documents" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'hr-documents' AND public.has_role(auth.uid(), 'reviewer'::public.app_role));
CREATE POLICY "Reviewers upload employee documents" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'hr-documents' AND public.has_role(auth.uid(), 'reviewer'::public.app_role));

-- Audit journal: company and category only, never the employee's name or the file.
CREATE TRIGGER audit_hr_employee_added AFTER INSERT ON public.hr_employees
  FOR EACH ROW EXECUTE FUNCTION public.log_audit('hr.employee_added', 'hr_employee', '', 'created_by', '');

CREATE FUNCTION public.log_hr_document() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM public.write_audit(
    coalesce(auth.uid(), NEW.uploaded_by), 'hr.document_added', 'hr_document', NEW.id, NULL,
    (SELECT e.company FROM public.hr_employees e WHERE e.id = NEW.employee_id), NEW.category
  );
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.log_hr_document() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER audit_hr_document_added AFTER INSERT ON public.hr_documents
  FOR EACH ROW EXECUTE FUNCTION public.log_hr_document();

CREATE FUNCTION public.log_hr_document_opened(_document_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  _uid uuid := auth.uid();
  _ctx text;
  _category text;
BEGIN
  -- Only someone who may read the document can leave a trace about it.
  IF _uid IS NULL OR NOT public.has_role(_uid, 'reviewer'::public.app_role) THEN RETURN; END IF;
  SELECT e.company, d.category INTO _ctx, _category
  FROM public.hr_documents d JOIN public.hr_employees e ON e.id = d.employee_id
  WHERE d.id = _document_id;
  IF NOT FOUND THEN RETURN; END IF;
  PERFORM public.write_audit(_uid, 'hr.document_opened', 'hr_document', _document_id, NULL, _ctx, _category);
END $$;
REVOKE EXECUTE ON FUNCTION public.log_hr_document_opened(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_hr_document_opened(uuid) TO authenticated, service_role;