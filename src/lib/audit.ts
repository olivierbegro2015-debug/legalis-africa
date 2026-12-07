/** One line of the audit journal, as the firm reads it. */
export type AuditEntry = {
  id: string;
  created_at: string;
  actor_id: string | null;
  actor_role: string;
  action: string;
  context: string;
  detail: string;
};

/** French wording of each recorded action; the codes are written by the database triggers. */
export const AUDIT_ACTIONS: Record<string, string> = {
  "mission.status_changed": "État d’une demande modifié",
  "document.added": "Document déposé",
  "document.opened": "Document ouvert",
  "mission.assigned": "Demande prise en charge",
  "mission.unassigned": "Demande rendue (plus de responsable)",
  "summary.confirmed": "Résumé de demande confirmé",
  "contract.deleted": "Contrat supprimé",
  "contract.copy_added": "Copie signée enregistrée",
  "contract.signed": "Contrat signé électroniquement",
  "payment.requested": "Paiement demandé",
  "payment.status_changed": "État d’un paiement modifié",
  "partner.applied": "Demande de partenariat déposée",
  "partner.decided": "Décision sur un partenaire",
  "referral.status_changed": "Suivi d’une recommandation modifié",
  "fiscal.declared": "Déclaration fiscale signalée",
  "fiscal.reviewed": "Déclaration fiscale vérifiée",
  "fiscal.withdrawn": "Déclaration fiscale retirée",
  "fiscal.obligation_deleted": "Obligation fiscale supprimée",
  "monthly.report_published": "Rapport mensuel publié",
  "monthly.followup_started": "Suivi mensuel démarré",
  "governance.meeting_deleted": "Réunion supprimée",
  "governance.convocation_sent": "Convocation envoyée",
  "hr.employee_added": "Salarié ajouté (documents RH)",
  "hr.document_added": "Document RH déposé",
  "hr.document_opened": "Document RH ouvert",
  "role.granted": "Accès cabinet attribué",
  "role.removed": "Accès cabinet retiré",
};

/** What happened, with the new state when the action carries one. An unknown code is shown as is, never hidden. */
export function auditLabel(action: string, detail = ""): string {
  const label = AUDIT_ACTIONS[action] ?? action;
  return detail ? `${label} : ${detail}` : label;
}

/** Who acted: the kind of account and a short mark that tells two accounts apart without naming anyone. */
export function auditActor(role: string, actorId: string | null): string {
  const kind = role === "cabinet" ? "Cabinet" : role === "client" ? "Client" : "Système";
  return actorId ? `${kind} · ${actorId.slice(0, 8)}` : kind;
}
