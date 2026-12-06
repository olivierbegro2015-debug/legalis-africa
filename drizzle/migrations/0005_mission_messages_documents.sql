CREATE TABLE public.mission_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mission_id uuid NOT NULL REFERENCES public.missions(id) ON DELETE CASCADE,
  author_id uuid NOT NULL DEFAULT auth.uid(),
  author_role text NOT NULL CHECK (author_role IN ('client', 'cabinet')),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX mission_messages_mission_id_idx ON public.mission_messages (mission_id, created_at);
GRANT SELECT, INSERT ON public.mission_messages TO authenticated;
GRANT ALL ON public.mission_messages TO service_role;
ALTER TABLE public.mission_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clients read messages of own missions" ON public.mission_messages FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.missions m WHERE m.id = mission_id AND m.user_id = auth.uid()));
CREATE POLICY "Clients write in own missions" ON public.mission_messages FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid() AND author_role = 'client'
    AND EXISTS (SELECT 1 FROM public.missions m WHERE m.id = mission_id AND m.user_id = auth.uid()));
CREATE POLICY "Reviewers read all messages" ON public.mission_messages FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'reviewer'));
CREATE POLICY "Reviewers answer for the firm" ON public.mission_messages FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid() AND author_role = 'cabinet' AND public.has_role(auth.uid(), 'reviewer'));

CREATE TABLE public.mission_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mission_id uuid NOT NULL REFERENCES public.missions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  file_name text NOT NULL CHECK (char_length(file_name) BETWEEN 1 AND 200),
  storage_path text NOT NULL UNIQUE,
  size_bytes integer NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 10485760),
  content_type text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX mission_documents_mission_id_idx ON public.mission_documents (mission_id, created_at);
CREATE INDEX mission_documents_user_id_idx ON public.mission_documents (user_id);
GRANT SELECT, INSERT ON public.mission_documents TO authenticated;
GRANT ALL ON public.mission_documents TO service_role;
ALTER TABLE public.mission_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clients read documents of own missions" ON public.mission_documents FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.missions m WHERE m.id = mission_id AND m.user_id = auth.uid()));
CREATE POLICY "Clients add documents to own missions" ON public.mission_documents FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid()
    AND storage_path LIKE auth.uid()::text || '/' || mission_id::text || '/%'
    AND EXISTS (SELECT 1 FROM public.missions m WHERE m.id = mission_id AND m.user_id = auth.uid()));
CREATE POLICY "Reviewers read all documents" ON public.mission_documents FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'reviewer'));

CREATE POLICY "Clients upload mission documents in own folder" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'mission-documents' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Clients open own mission documents" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'mission-documents' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Reviewers open mission documents" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'mission-documents' AND public.has_role(auth.uid(), 'reviewer'));