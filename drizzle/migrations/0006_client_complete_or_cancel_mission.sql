REVOKE UPDATE ON public.missions FROM authenticated;
GRANT UPDATE (status, description) ON public.missions TO authenticated;
CREATE POLICY "Clients complete or cancel unqualified missions" ON public.missions FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND status = 'à qualifier')
  WITH CHECK (auth.uid() = user_id AND status IN ('à qualifier', 'annulé'));