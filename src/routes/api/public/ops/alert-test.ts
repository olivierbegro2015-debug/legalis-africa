import { createFileRoute } from "@tanstack/react-router";

// Lets the firm's technical operator check that error alerts really leave the published site.
// The caller proves knowledge of a dedicated secret by signing the current time; nothing in the
// request body is read, so no data can be injected into the alert.
export const Route = createFileRoute("/api/public/ops/alert-test")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["OPS_ALERT_TEST_SECRET"] ?? "";
        if (!secret) return new Response("not configured", { status: 503 });
        const { opsSignatureValid, reportFailure } = await import("@/lib/ops-log.server");
        if (!opsSignatureValid(request.headers.get("x-ops-signature") ?? "", secret, new Date())) {
          return new Response("invalid signature", { status: 401 });
        }
        const outcome = await reportFailure(request, { event: "alert.test", status: 500, test: true });
        return Response.json({ outcome });
      },
    },
  },
});
