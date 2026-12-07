import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { DOCUMENT_BUCKET } from "@/lib/mission-exchange";
import { signedInUserId } from "@/lib/request-auth.server";
import { logEvent } from "@/lib/ops-log.server";

// Sends one document to the signed-in person asking for it. Access is checked on every request, as that person,
// so no link exists that could be passed on or keep working after access is withdrawn.
export const Route = createFileRoute("/api/documents/$id")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (!(await signedInUserId(request))) return new Response("Connexion requise.", { status: 401 });
        const id = z.string().uuid().safeParse(params.id);
        if (!id.success) return new Response("Document introuvable.", { status: 404 });
        // Row-level rules apply to both reads below: the caller's own token is the only credential used.
        const supabase = createClient(
          process.env["SUPABASE_URL"]!,
          process.env["SUPABASE_PUBLISHABLE_KEY"]!,
          {
            auth: { persistSession: false, autoRefreshToken: false },
            global: { headers: { Authorization: request.headers.get("authorization") ?? "" } },
          },
        );
        const { data: doc } = await supabase
          .from("mission_documents")
          .select("storage_path, file_name, content_type")
          .eq("id", id.data)
          .maybeSingle();
        if (!doc) return new Response("Document introuvable.", { status: 404 });
        const { data: file, error } = await supabase.storage
          .from(DOCUMENT_BUCKET)
          .download(doc.storage_path);
        if (error || !file) return new Response("Document introuvable.", { status: 404 });
        // The opening is written to the audit journal by the database, as the caller; a failed trace is journalised.
        const { error: traceError } = await supabase.rpc("log_document_opened", {
          _document_id: id.data,
          _signed_copy: false,
        });
        if (traceError) logEvent("warn", "audit_trace_failed", { route: "/api/documents/$id" });
        return new Response(file, {
          headers: {
            "Content-Type": doc.content_type,
            "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(doc.file_name)}`,
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
