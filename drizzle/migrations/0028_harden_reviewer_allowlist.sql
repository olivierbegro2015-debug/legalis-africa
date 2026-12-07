REVOKE ALL ON public.reviewer_emails FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.user_roles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.user_roles TO authenticated;

CREATE OR REPLACE FUNCTION public.assign_reviewer_role()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  -- Only a sign-in method that proves the address is trusted to open the firm's role.
  IF NEW.email_confirmed_at IS NOT NULL AND NEW.email IS NOT NULL
     AND coalesce(NEW.raw_app_meta_data ->> 'provider', '') IN ('email', 'google')
     AND EXISTS (SELECT 1 FROM public.reviewer_emails WHERE email = lower(NEW.email)) THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'reviewer')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN NEW;
END; $function$;
REVOKE ALL ON FUNCTION public.assign_reviewer_role() FROM PUBLIC, anon, authenticated;