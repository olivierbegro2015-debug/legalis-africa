import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

// CinetPay calls this address when a payment changes. The call must carry CinetPay's signature (x-token);
// the transaction's state is then still asked from CinetPay with the firm's keys, so the body alone confirms nothing.
const Notice = z.object({ cpm_trans_id: z.string().regex(/^[0-9a-f]{32}$/) });

export const Route = createFileRoute("/api/public/payments/cinetpay")({
  server: {
    handlers: {
      // CinetPay pings the address to check it answers.
      GET: async () => new Response("ok"),
      POST: async ({ request }) => {
        const { availableProviders, attemptByRef, settleAttempt } = await import("@/lib/payments.server");
        if (!availableProviders().cinetpay) return new Response("not configured", { status: 503 });
        const raw = await request.text();
        let fields: Record<string, unknown> = Object.fromEntries(new URLSearchParams(raw));
        if (raw.trim().startsWith("{")) {
          try {
            fields = JSON.parse(raw) as Record<string, unknown>;
          } catch {
            return new Response("invalid", { status: 400 });
          }
        }
        const { validCinetpayToken } = await import("@/lib/cinetpay-signature.server");
        if (!validCinetpayToken(fields, request.headers.get("x-token"), process.env["CINETPAY_SECRET_KEY"])) {
          return new Response("unauthorized", { status: 401 });
        }
        const parsed = Notice.safeParse(fields);
        if (!parsed.success) return new Response("invalid", { status: 400 });
        const attemptId = await attemptByRef("cinetpay", parsed.data.cpm_trans_id);
        if (attemptId) await settleAttempt(attemptId);
        return new Response("ok");
      },
    },
  },
});
