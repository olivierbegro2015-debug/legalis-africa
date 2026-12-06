REVOKE ALL ON public.mission_messages, public.mission_documents FROM anon;
REVOKE UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.mission_messages, public.mission_documents FROM authenticated;