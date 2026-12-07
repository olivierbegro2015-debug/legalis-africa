import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

// Daily job: reminds clients of the pieces the firm still waits for. Only the managed schedule may call it.
export const Route = createFileRoute("/api/public/jobs/document-reminders")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const { sendDueDocumentReminders } = await import("@/lib/document-reminders.server");
        try {
          return Response.json(await sendDueDocumentReminders(new Date()));
        } catch {
          return new Response("reminders failed", { status: 500 });
        }
      },
    },
  },
});
