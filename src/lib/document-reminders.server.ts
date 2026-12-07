import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { sendTemplateEmail } from "@/lib/email-templates/send-email";
import { alertFirm } from "@/lib/firm-alerts.server";
import { emailLink } from "@/lib/auth-return";
import { COMPANY } from "@/lib/legal";
import { REPORT_PUBLISHED } from "@/lib/monthly-control";
import {
  PENDING_ITEM_STATUSES,
  daysSince,
  isLastReminder,
  onePerClient,
  reminderStep,
} from "@/lib/document-reminders";

/**
 * Sends the reminders due today. The ledger row is written before the e-mail, so two runs can never
 * send the same reminder twice; it is removed when the send fails, so the next run tries again.
 */
export async function sendDueDocumentReminders(now: Date) {
  const { data: controls, error } = await supabaseAdmin
    .from("monthly_controls")
    .select("id, user_id, company, created_at, missions(reference), monthly_control_items(label, status, position), document_reminders(step)")
    .neq("status", REPORT_PUBLISHED)
    .limit(500);
  if (error) throw new Error("controls not readable");

  const candidates = [];
  for (const c of controls ?? []) {
    const pieces = [...c.monthly_control_items]
      .filter((i) => PENDING_ITEM_STATUSES.includes(i.status))
      .sort((a, b) => a.position - b.position)
      .map((i) => i.label);
    if (!pieces.length) continue;
    const step = reminderStep(daysSince(c.created_at, now), c.document_reminders.map((r) => r.step));
    if (!step) continue;
    candidates.push({
      controlId: c.id,
      userId: c.user_id,
      company: c.company,
      requestedAt: c.created_at,
      reference: c.missions?.reference ?? "",
      pieces,
      step,
    });
  }

  const since = new Date(now.getTime() - 20 * 3_600_000).toISOString();
  const { data: recent } = await supabaseAdmin.from("document_reminders").select("user_id").gte("sent_at", since);
  const due = onePerClient(candidates, new Set((recent ?? []).map((r) => r.user_id)));

  let sent = 0;
  for (const d of due) {
    const { data: account } = await supabaseAdmin.auth.admin.getUserById(d.userId);
    const email = account.user?.email_confirmed_at ? account.user.email : undefined;
    if (!email) continue;
    const { error: claimError } = await supabaseAdmin
      .from("document_reminders")
      .insert({ control_id: d.controlId, user_id: d.userId, step: d.step });
    if (claimError) continue;
    const last = isLastReminder(d.step);
    try {
      const result = await sendTemplateEmail("document-reminder", email, {
        templateData: { reference: d.reference, company: d.company, pieces: d.pieces, last, link: emailLink("/suivi-mensuel") },
        idempotencyKey: `document-reminder-${d.controlId}-${d.step}`,
        replyTo: COMPANY.email,
      });
      if (result.sent) sent += 1;
    } catch {
      await supabaseAdmin.from("document_reminders").delete().eq("control_id", d.controlId).eq("step", d.step);
      console.error("document reminder not sent", d.controlId);
      continue;
    }
    if (last) {
      await alertFirm(
        `document-reminder-${d.controlId}`,
        "Dernière relance documentaire envoyée",
        [`Dossier ${d.reference}${d.company ? ` (${d.company})` : ""}`, `${d.pieces.length} pièce(s) toujours attendue(s) après trois relances.`],
        "/suivi-mensuel",
      );
    }
  }
  return { due: due.length, sent };
}
