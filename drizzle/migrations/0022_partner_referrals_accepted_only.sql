DROP POLICY "Partners read own referrals" ON public.partner_referrals;
CREATE POLICY "Accepted partners read own referrals" ON public.partner_referrals FOR SELECT TO authenticated
  USING (
    partner_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.partner_applications a WHERE a.user_id = auth.uid() AND a.status = 'acceptée')
  );