CREATE TABLE public.profiles (id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, display_name text NOT NULL DEFAULT '', company text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clients read own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Clients update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE FUNCTION public.create_client_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$ BEGIN INSERT INTO public.profiles (id, display_name, company) VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name',''), COALESCE(NEW.raw_user_meta_data->>'company','')); RETURN NEW; END; $$;
CREATE TRIGGER create_client_profile AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.create_client_profile();
INSERT INTO public.profiles(id,display_name,company) SELECT id,COALESCE(raw_user_meta_data->>'display_name',''),COALESCE(raw_user_meta_data->>'company','') FROM auth.users ON CONFLICT(id) DO NOTHING;