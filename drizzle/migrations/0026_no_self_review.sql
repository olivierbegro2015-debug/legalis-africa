ALTER POLICY "Reviewers decide partner applications" ON public.partner_applications
  USING (public.has_role(auth.uid(), 'reviewer'::public.app_role) AND user_id <> auth.uid())
  WITH CHECK (
    public.has_role(auth.uid(), 'reviewer'::public.app_role)
    AND user_id <> auth.uid()
    AND ((decided_by IS NULL) OR (decided_by = auth.uid()))
  );

CREATE OR REPLACE FUNCTION public.review_fiscal_filing(_filing_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF NOT public.has_role(auth.uid(), 'reviewer') THEN RETURN false; END IF;
  -- A reviewer never verifies a filing they deposited themselves.
  UPDATE public.fiscal_filings SET reviewed_by = auth.uid(), reviewed_at = now()
  WHERE id = _filing_id AND reviewed_at IS NULL AND user_id <> auth.uid();
  RETURN FOUND;
END; $function$;

REVOKE ALL ON FUNCTION public.review_fiscal_filing(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_fiscal_filing(uuid) TO authenticated, service_role;