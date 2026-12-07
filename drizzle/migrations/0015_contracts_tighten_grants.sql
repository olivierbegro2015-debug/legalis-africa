REVOKE ALL ON public.contract_documents FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.contract_documents TO authenticated;
REVOKE ALL ON public.client_contracts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.client_contracts TO authenticated;
GRANT UPDATE (company, title, counterparty, kind, start_date, end_date, notice_days, auto_renewal, updated_at) ON public.client_contracts TO authenticated;