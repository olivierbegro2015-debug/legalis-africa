CREATE TABLE public.client_companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 180),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX client_companies_owner_name ON public.client_companies (user_id, lower(name));

REVOKE ALL ON public.client_companies FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.client_companies TO authenticated;
GRANT ALL ON public.client_companies TO service_role;

ALTER TABLE public.client_companies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Clients read own companies" ON public.client_companies
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Clients add own companies" ON public.client_companies
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Clients remove own companies" ON public.client_companies
  FOR DELETE TO authenticated USING (user_id = auth.uid());

ALTER TABLE public.profiles
  ADD COLUMN active_company_id uuid REFERENCES public.client_companies(id) ON DELETE SET NULL;
GRANT UPDATE (active_company_id) ON public.profiles TO authenticated;

-- Every write path that names a company adds it to the account's list.
CREATE FUNCTION public.register_client_company() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _owner uuid := (to_jsonb(NEW) ->> TG_ARGV[0])::uuid;
  _name text := btrim(coalesce(NEW.company, ''));
BEGIN
  IF _owner IS NOT NULL AND _name <> '' AND char_length(_name) <= 180 THEN
    INSERT INTO public.client_companies (user_id, name) VALUES (_owner, _name) ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.register_client_company() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER register_company AFTER INSERT OR UPDATE OF company ON public.missions
  FOR EACH ROW EXECUTE FUNCTION public.register_client_company('user_id');
CREATE TRIGGER register_company AFTER INSERT OR UPDATE OF company ON public.client_contracts
  FOR EACH ROW EXECUTE FUNCTION public.register_client_company('user_id');
CREATE TRIGGER register_company AFTER INSERT OR UPDATE OF company ON public.governance_decisions
  FOR EACH ROW EXECUTE FUNCTION public.register_client_company('user_id');
CREATE TRIGGER register_company AFTER INSERT OR UPDATE OF company ON public.fiscal_obligations
  FOR EACH ROW EXECUTE FUNCTION public.register_client_company('user_id');
CREATE TRIGGER register_company AFTER INSERT OR UPDATE OF company ON public.legal_files
  FOR EACH ROW EXECUTE FUNCTION public.register_client_company('user_id');
CREATE TRIGGER register_company AFTER INSERT OR UPDATE OF company ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.register_client_company('id');

-- Companies already named in existing records.
INSERT INTO public.client_companies (user_id, name)
SELECT user_id, btrim(company) FROM (
  SELECT id AS user_id, company FROM public.profiles
  UNION ALL SELECT user_id, company FROM public.legal_files
  UNION ALL SELECT user_id, company FROM public.missions
  UNION ALL SELECT user_id, company FROM public.client_contracts
  UNION ALL SELECT user_id, company FROM public.governance_decisions
  UNION ALL SELECT user_id, company FROM public.fiscal_obligations
) s
WHERE btrim(coalesce(company, '')) <> '' AND char_length(btrim(company)) <= 180
ON CONFLICT DO NOTHING;