import { sendTemplateEmail } from "@/lib/email-templates/send-email";
import { emailLink, type ReturnPath } from "@/lib/auth-return";

/**
 * Tells the firm by email that something new arrived. The template has a fixed recipient.
 * An alert that fails never blocks the action that triggered it: the record is already saved.
 */
export async function alertFirm(key: string, title: string, lines: string[], path: ReturnPath) {
  try {
    const link = emailLink(path);
    await sendTemplateEmail("firm-alert", "", {
      templateData: { title, lines, link },
      idempotencyKey: `firm-alert-${key}`,
    });
  } catch (error) {
    console.error("firm alert not sent", key, error instanceof Error ? error.message : error);
  }
}
