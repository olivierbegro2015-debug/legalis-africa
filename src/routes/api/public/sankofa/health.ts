import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/public/sankofa/health")({
  server: {
    handlers: {
      GET: () =>
        Response.json(
          {
            service: "LEGALIS AFRICA — SANKOFA interface",
            version: "1.0.0",
            webhookConfigured: Boolean(process.env["SANKOFA_WEBHOOK_SECRET"]),
            synchronizationActive: false,
          },
          { headers: { "Cache-Control": "no-store" } },
        ),
    },
  },
});
