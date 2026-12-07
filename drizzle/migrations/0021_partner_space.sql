CREATE TABLE public.partner_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE DEFAULT auth.uid(),
  organisation text NOT NULL CHECK (char_length(organisation) BETWEEN 1 AND 180),
  activity text NOT NULL CHECK (char_length(activity) BETWEEN 1 AND 80),
  contact_name text NOT NULL CHECK (char_length(contact_name) BETWEEN 1 AND 180),
  phone text NOT NULL DEFAULT '' CHECK (char_length(phone) <= 40),
  country text NOT NULL DEFAULT '' CHECK (char_length(country) <= 80),
  email text NOT NULL DEFAULT '' CHECK (char_length(email) <= 254),
  message text NOT NULL DEFAULT '' CHECK (char_length(message) <= 2000),
  status text NOT NULL DEFAULT 'à étudier' CHECK (status IN ('à étudier','acceptée','refusée')),
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((status = 'à étudier') = (decided_by IS NULL)),
  CHECK ((decided_by IS NULL) = (decided_at IS NULL))
);
REVOKE ALL ON public.partner_applications FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.partner_applications TO authenticated;
GRANT INSERT (organisation, activity, contact_name, phone, country, email, message) ON public.partner_applications TO authenticated;
GRANT UPDATE (status, decided_by, decided_at) ON public.partner_applications TO authenticated;
GRANT ALL ON public.partner_applications TO service_role;
ALTER TABLE public.partner_applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Applicants read own partner application" ON public.partner_applications FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Applicants submit own partner application" ON public.partner_applications FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND status = 'à étudier');
CREATE POLICY "Reviewers read partner applications" ON public.partner_applications FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'reviewer'));
CREATE POLICY "Reviewers decide partner applications" ON public.partner_applications FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'reviewer'))
  WITH CHECK (public.has_role(auth.uid(), 'reviewer') AND (decided_by IS NULL OR decided_by = auth.uid()));

CREATE TABLE public.partner_referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id uuid NOT NULL DEFAULT auth.uid(),
  company text NOT NULL CHECK (char_length(company) BETWEEN 1 AND 180),
  contact_name text NOT NULL CHECK (char_length(contact_name) BETWEEN 1 AND 180),
  contact_phone text NOT NULL DEFAULT '' CHECK (char_length(contact_phone) <= 40),
  contact_email text NOT NULL DEFAULT '' CHECK (char_length(contact_email) <= 254),
  need text NOT NULL CHECK (char_length(need) BETWEEN 10 AND 2000),
  service_slug text NOT NULL DEFAULT '' CHECK (char_length(service_slug) <= 80),
  consent boolean NOT NULL CHECK (consent),
  status text NOT NULL DEFAULT 'reçue' CHECK (status IN ('reçue','contactée','devenue cliente','sans suite')),
  status_by uuid,
  status_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (contact_phone <> '' OR contact_email <> '')
);
CREATE INDEX partner_referrals_partner_id_idx ON public.partner_referrals (partner_id, created_at DESC);
REVOKE ALL ON public.partner_referrals FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.partner_referrals TO authenticated;
GRANT INSERT (company, contact_name, contact_phone, contact_email, need, service_slug, consent) ON public.partner_referrals TO authenticated;
GRANT UPDATE (status, status_by, status_at) ON public.partner_referrals TO authenticated;
GRANT ALL ON public.partner_referrals TO service_role;
ALTER TABLE public.partner_referrals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Partners read own referrals" ON public.partner_referrals FOR SELECT TO authenticated USING (partner_id = auth.uid());
CREATE POLICY "Accepted partners add referrals" ON public.partner_referrals FOR INSERT TO authenticated
  WITH CHECK (
    partner_id = auth.uid() AND status = 'reçue'
    AND EXISTS (SELECT 1 FROM public.partner_applications a WHERE a.user_id = auth.uid() AND a.status = 'acceptée')
  );
CREATE POLICY "Reviewers read referrals" ON public.partner_referrals FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'reviewer'));
CREATE POLICY "Reviewers follow referrals" ON public.partner_referrals FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'reviewer'))
  WITH CHECK (public.has_role(auth.uid(), 'reviewer') AND status_by = auth.uid());