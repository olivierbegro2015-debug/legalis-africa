import { getRequest } from '@tanstack/react-start/server';
import { z } from 'zod';
import { sendTemplateEmail } from '@/lib/email-templates/send-email';
import { COMPANY } from '@/lib/legal';

/** Recipient and event identity come only from the saved application, never the browser. */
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
        link: new URL('/espace-partenaire', getRequest().url).toString(),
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