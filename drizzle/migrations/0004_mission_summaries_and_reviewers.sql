CREATE TYPE public.app_role AS ENUM ('reviewer');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE TABLE public.reviewer_emails (
  email text PRIMARY KEY CHECK (email = lower(email)),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.reviewer_emails TO service_role;
ALTER TABLE public.reviewer_emails ENABLE ROW LEVEL SECURITY;
INSERT INTO public.reviewer_emails (email) VALUES ('olivier.begro@legalisafrica1.com');

CREATE FUNCTION public.assign_reviewer_role() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.email_confirmed_at IS NOT NULL AND NEW.email IS NOT NULL
     AND EXISTS (SELECT 1 FROM public.reviewer_emails WHERE email = lower(NEW.email)) THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'reviewer')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.assign_reviewer_role() FROM public, anon, authenticated;
CREATE TRIGGER assign_reviewer_role_on_confirmed_email
AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.assign_reviewer_role();

CREATE TABLE public.mission_summaries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mission_id uuid NOT NULL UNIQUE REFERENCES public.missions(id) ON DELETE CASCADE,
  summary text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'à confirmer' CHECK (status IN ('à confirmer','confirmé','échec')),
  confirmed_by uuid,
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((status = 'confirmé') = (confirmed_by IS NOT NULL AND confirmed_at IS NOT NULL))
);
GRANT SELECT, INSERT, UPDATE ON public.mission_summaries TO authenticated;
GRANT ALL ON public.mission_summaries TO service_role;
ALTER TABLE public.mission_summaries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Reviewers read summaries" ON public.mission_summaries FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'reviewer'));
CREATE POLICY "Reviewers add summaries" ON public.mission_summaries FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'reviewer') AND (confirmed_by IS NULL OR confirmed_by = auth.uid()));
CREATE POLICY "Reviewers update summaries" ON public.mission_summaries FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'reviewer')) WITH CHECK (public.has_role(auth.uid(), 'reviewer') AND (confirmed_by IS NULL OR confirmed_by = auth.uid()));

CREATE POLICY "Reviewers read all missions" ON public.missions FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'reviewer'));