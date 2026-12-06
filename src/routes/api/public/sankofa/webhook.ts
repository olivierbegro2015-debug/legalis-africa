import { createFileRoute } from "@tanstack/react-router";
import { sankofaEventSchema, verifySankofaSignature } from "@/lib/sankofa-webhook";
export const Route = createFileRoute("/api/public/sankofa/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["SANKOFA_WEBHOOK_SECRET"];
        if (!secret) return Response.json({ error: "NOT_CONFIGURED" }, { status: 503 });
        const contentLength = Number(request.headers.get("content-length") ?? 0);
        if (contentLength > 16384)
          return Response.json({ error: "PAYLOAD_TOO_LARGE" }, { status: 413 });
        if (!request.headers.get("content-type")?.includes("application/json"))
          return Response.json({ error: "JSON_REQUIRED" }, { status: 415 });
        const raw = await request.text();
        if (new TextEncoder().encode(raw).length > 16384)
          return Response.json({ error: "PAYLOAD_TOO_LARGE" }, { status: 413 });
        if (
          !(await verifySankofaSignature(
            secret,
            request.headers.get("x-sankofa-timestamp"),
            request.headers.get("x-sankofa-signature"),
            raw,
          ))
        )
          return Response.json({ error: "INVALID_SIGNATURE" }, { status: 401 });
        let payload: unknown;
        try {
          payload = JSON.parse(raw);
        } catch {
          return Response.json({ error: "INVALID_JSON" }, { status: 400 });
        }
        const parsed = sankofaEventSchema.safeParse(payload);
        if (!parsed.success) return Response.json({ error: "INVALID_EVENT" }, { status: 400 });
        const e = parsed.data;
        if (
          request.headers.get("x-sankofa-delivery") !== e.id ||
          request.headers.get("x-sankofa-event") !== e.event
        )
          return Response.json({ error: "HEADER_MISMATCH" }, { status: 400 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error } = await supabaseAdmin
          .from("sankofa_event_receipts")
          .insert({
            delivery_id: e.id,
            event_type: e.event,
            business_id: e.businessId,
            target_id: e.targetId,
            occurred_at: e.occurredAt,
            api_version: e.apiVersion,
          });
        if (error?.code === "23505") return Response.json({ received: true, duplicate: true });
        if (error) {
          console.error("Sankofa receipt persistence failed", error.code);
          return Response.json({ error: "RECEIPT_FAILED" }, { status: 500 });
        }
        return Response.json({ received: true, synchronized: false }, { status: 202 });
      },
    },
  },
});
