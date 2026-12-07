CREATE TABLE public.audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  actor_id uuid,
  actor_role text NOT NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  subject_id uuid,
  context text NOT NULL DEFAULT '',
  detail text NOT NULL DEFAULT ''
);
CREATE INDEX audit_log_created_at_idx ON public.audit_log (created_at DESC);
CREATE INDEX audit_log_subject_id_idx ON public.audit_log (subject_id);
CREATE INDEX audit_log_actor_id_idx ON public.audit_log (actor_id);

REVOKE ALL ON public.audit_log FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON public.audit_log TO authenticated;
GRANT SELECT ON public.audit_log TO service_role;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Reviewers read the audit log" ON public.audit_log
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'reviewer'::public.app_role));

-- Single writer: works out who acted (firm, client or system) and keeps texts short.
CREATE FUNCTION public.write_audit(_actor uuid, _action text, _entity_type text, _entity_id uuid, _subject uuid, _context text, _detail text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $function$
BEGIN
  INSERT INTO public.audit_log (actor_id, actor_role, action, entity_type, entity_id, subject_id, context, detail)
  VALUES (
    _actor,
    CASE WHEN _actor IS NULL THEN 'système'
         WHEN EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _actor AND role = 'reviewer') THEN 'cabinet'
         ELSE 'client' END,
    _action, _entity_type, _entity_id, _subject,
    left(coalesce(_context, ''), 200), left(coalesce(_detail, ''), 80)
  );
END; $function$;
REVOKE ALL ON FUNCTION public.write_audit(uuid, text, text, uuid, uuid, text, text) FROM PUBLIC, anon, authenticated;

-- Trigger arguments: action, entity type, subject column, fallback actor column ('' for none), detail column ('' for none).
CREATE FUNCTION public.log_audit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $function$
DECLARE
  _row jsonb;
  _ctx text := '';
  _subject uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN _row := to_jsonb(OLD); ELSE _row := to_jsonb(NEW); END IF;
  _subject := nullif(_row ->> TG_ARGV[2], '')::uuid;
  IF TG_TABLE_NAME = 'missions' THEN
    _ctx := concat_ws(' · ', _row ->> 'reference', _row ->> 'company');
  ELSIF TG_TABLE_NAME IN ('client_contracts', 'governance_decisions') THEN
    _ctx := concat_ws(' · ', _row ->> 'company', _row ->> 'title');
  ELSIF _row ? 'mission_id' THEN
    SELECT concat_ws(' · ', m.reference, m.company), m.user_id INTO _ctx, _subject
    FROM public.missions m WHERE m.id = (_row ->> 'mission_id')::uuid;
  ELSIF _row ? 'contract_id' THEN
    SELECT concat_ws(' · ', c.company, c.title) INTO _ctx
    FROM public.client_contracts c WHERE c.id = (_row ->> 'contract_id')::uuid;
  ELSIF _row ? 'decision_id' THEN
    SELECT concat_ws(' · ', g.company, g.title) INTO _ctx
    FROM public.governance_decisions g WHERE g.id = (_row ->> 'decision_id')::uuid;
  ELSE
    _ctx := coalesce(_row ->> 'company', _row ->> 'organisation', '');
  END IF;
  PERFORM public.write_audit(
    coalesce(auth.uid(), nullif(_row ->> nullif(TG_ARGV[3], ''), '')::uuid),
    TG_ARGV[0], TG_ARGV[1],
    nullif(_row ->> 'id', '')::uuid,
    _subject, _ctx,
    _row ->> nullif(TG_ARGV[4], '')
  );
  RETURN NULL;
END; $function$;
REVOKE ALL ON FUNCTION public.log_audit() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER audit_mission_status AFTER UPDATE ON public.missions FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.log_audit('mission.status_changed', 'mission', 'user_id', '', 'status');

CREATE TRIGGER audit_mission_document AFTER INSERT ON public.mission_documents FOR EACH ROW
  EXECUTE FUNCTION public.log_audit('document.added', 'mission_document', 'user_id', 'user_id', '');

CREATE TRIGGER audit_summary_confirmed AFTER INSERT OR UPDATE ON public.mission_summaries FOR EACH ROW
  WHEN (NEW.confirmed_at IS NOT NULL)
  EXECUTE FUNCTION public.log_audit('summary.confirmed', 'mission_summary', '', 'confirmed_by', '');

CREATE TRIGGER audit_contract_deleted AFTER DELETE ON public.client_contracts FOR EACH ROW
  EXECUTE FUNCTION public.log_audit('contract.deleted', 'contract', 'user_id', '', '');
CREATE TRIGGER audit_contract_document AFTER INSERT ON public.contract_documents FOR EACH ROW
  EXECUTE FUNCTION public.log_audit('contract.copy_added', 'contract_document', 'user_id', 'user_id', '');
CREATE TRIGGER audit_contract_signed AFTER INSERT ON public.contract_signatures FOR EACH ROW
  EXECUTE FUNCTION public.log_audit('contract.signed', 'contract_signature', 'user_id', 'user_id', '');

CREATE TRIGGER audit_payment_requested AFTER INSERT ON public.payment_requests FOR EACH ROW
  EXECUTE FUNCTION public.log_audit('payment.requested', 'payment_request', 'user_id', 'created_by', '');
CREATE TRIGGER audit_payment_status AFTER UPDATE ON public.payment_requests FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.log_audit('payment.status_changed', 'payment_request', 'user_id', '', 'status');

CREATE TRIGGER audit_partner_applied AFTER INSERT ON public.partner_applications FOR EACH ROW
  EXECUTE FUNCTION public.log_audit('partner.applied', 'partner_application', 'user_id', 'user_id', '');
CREATE TRIGGER audit_partner_decided AFTER UPDATE ON public.partner_applications FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.log_audit('partner.decided', 'partner_application', 'user_id', 'decided_by', 'status');
CREATE TRIGGER audit_referral_status AFTER UPDATE ON public.partner_referrals FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.log_audit('referral.status_changed', 'partner_referral', 'partner_id', 'status_by', 'status');

CREATE TRIGGER audit_fiscal_declared AFTER INSERT ON public.fiscal_filings FOR EACH ROW
  EXECUTE FUNCTION public.log_audit('fiscal.declared', 'fiscal_filing', 'user_id', 'user_id', '');
CREATE TRIGGER audit_fiscal_reviewed AFTER UPDATE ON public.fiscal_filings FOR EACH ROW
  WHEN (OLD.reviewed_at IS NULL AND NEW.reviewed_at IS NOT NULL)
  EXECUTE FUNCTION public.log_audit('fiscal.reviewed', 'fiscal_filing', 'user_id', 'reviewed_by', '');
CREATE TRIGGER audit_fiscal_withdrawn AFTER DELETE ON public.fiscal_filings FOR EACH ROW
  EXECUTE FUNCTION public.log_audit('fiscal.withdrawn', 'fiscal_filing', 'user_id', '', '');
CREATE TRIGGER audit_fiscal_obligation_deleted AFTER DELETE ON public.fiscal_obligations FOR EACH ROW
  EXECUTE FUNCTION public.log_audit('fiscal.obligation_deleted', 'fiscal_obligation', 'user_id', '', '');

CREATE TRIGGER audit_monthly_published AFTER UPDATE ON public.monthly_controls FOR EACH ROW
  WHEN (OLD.validated_at IS NULL AND NEW.validated_at IS NOT NULL)
  EXECUTE FUNCTION public.log_audit('monthly.report_published', 'monthly_control', 'user_id', 'validated_by', '');
CREATE TRIGGER audit_monthly_followup AFTER INSERT ON public.monthly_followups FOR EACH ROW
  EXECUTE FUNCTION public.log_audit('monthly.followup_started', 'monthly_followup', 'user_id', 'started_by', '');

CREATE TRIGGER audit_meeting_deleted AFTER DELETE ON public.governance_decisions FOR EACH ROW
  EXECUTE FUNCTION public.log_audit('governance.meeting_deleted', 'governance_decision', 'user_id', '', '');
CREATE TRIGGER audit_convocation_sent AFTER INSERT ON public.convocation_sends FOR EACH ROW
  EXECUTE FUNCTION public.log_audit('governance.convocation_sent', 'convocation_send', 'user_id', 'user_id', '');

CREATE TRIGGER audit_role_granted AFTER INSERT ON public.user_roles FOR EACH ROW
  EXECUTE FUNCTION public.log_audit('role.granted', 'user_role', 'user_id', '', 'role');
CREATE TRIGGER audit_role_removed AFTER DELETE ON public.user_roles FOR EACH ROW
  EXECUTE FUNCTION public.log_audit('role.removed', 'user_role', 'user_id', '', 'role');

-- Called by the private download routes, as the caller, once the file has been read under row-level rules.
CREATE FUNCTION public.log_document_opened(_document_id uuid, _signed_copy boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $function$
DECLARE
  _uid uuid := auth.uid();
  _owner uuid;
  _uploader uuid;
  _ctx text;
BEGIN
  IF _uid IS NULL THEN RETURN; END IF;
  IF _signed_copy THEN
    SELECT c.user_id, d.user_id, concat_ws(' · ', c.company, c.title) INTO _owner, _uploader, _ctx
    FROM public.contract_documents d JOIN public.client_contracts c ON c.id = d.contract_id
    WHERE d.id = _document_id;
  ELSE
    SELECT m.user_id, d.user_id, concat_ws(' · ', m.reference, m.company) INTO _owner, _uploader, _ctx
    FROM public.mission_documents d JOIN public.missions m ON m.id = d.mission_id
    WHERE d.id = _document_id;
  END IF;
  IF _owner IS NULL THEN RETURN; END IF;
  -- Only someone who may read the document can leave a trace about it.
  IF _uid <> _owner AND _uid <> _uploader AND NOT public.has_role(_uid, 'reviewer'::public.app_role) THEN RETURN; END IF;
  PERFORM public.write_audit(
    _uid, 'document.opened',
    CASE WHEN _signed_copy THEN 'contract_document' ELSE 'mission_document' END,
    _document_id, _owner, _ctx, ''
  );
END; $function$;
REVOKE ALL ON FUNCTION public.log_document_opened(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_document_opened(uuid, boolean) TO authenticated, service_role;