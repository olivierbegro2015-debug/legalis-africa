import { z } from 'zod';
import { sendTemplateEmail } from '@/lib/email-templates/send-email';
import { COMPANY } from '@/lib/legal';
import { emailLink } from '@/lib/auth-return';

/** The recipient is the applicant's confirmed account address, resolved by the caller; the event identity comes from the saved application. */
export async function notifyPartnerDecision(application: {
  id: string;
  email: string;
  contact_name: string;
  organisation: string;
  decided_at: string | null;
}, decision: 'accepted' | 'revoked') {
  if (!z.email().safeParse(application.email).success || !application.decided_at) return 'failed' as const;
  try {
    const result = await sendTemplateEmail('partner-decision', application.email, {
      templateData: {
        decision,
        name: application.contact_name,
        organisation: application.organisation,
        link: emailLink('/espace-partenaire'),
      },
      idempotencyKey: `partner-decision-${application.id}-${application.decided_at}-${decision}`,
      replyTo: COMPANY.email,
    });
    return result.sent ? ('sent' as const) : ('suppressed' as const);
  } catch {
    // The access change is already saved; mail failure must not undo or obscure it.
    console.error('Partner decision notification failed', application.id);
    return 'failed' as const;
  }
}