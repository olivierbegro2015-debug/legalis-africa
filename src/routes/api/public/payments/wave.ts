import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

// Wave calls this address when a checkout session changes. The signature is checked on the raw body,
// then the session's state is asked from Wave itself before anything is marked paid.
const Event = z.object({ data: z.object({ id: z.string().min(3).max(120) }) });

export const Route = createFileRoute("/api/public/payments/wave")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { availableProviders, attemptByRef, settleAttempt, waveSignatureValid } = await import("@/lib/payments.server");
        const secret = process.env["WAVE_WEBHOOK_SECRET"] ?? "";
        if (!availableProviders().wave || !secret) return new Response("not configured", { status: 503 });
        const raw = await request.text();
        const header = request.headers.get("wave-signature") ?? "";
        if (!waveSignatureValid(header, raw, secret, new Date())) return new Response("invalid signature", { status: 401 });
        let body: unknown;
        try {
          body = JSON.parse(raw);
        } catch {
          return new Response("invalid", { status: 400 });
        }
        const parsed = Event.safeParse(body);
        // A signed event about something other than a checkout session (Wave's portal test event, for
        // instance) is acknowledged and ignored: a refusal would make Wave retry it for three days.
        if (!parsed.success) return new Response("ignored");
        const attemptId = await attemptByRef("wave", parsed.data.data.id);
        if (attemptId) await settleAttempt(attemptId);
        return new Response("ok");
      },
    },
  },
});
