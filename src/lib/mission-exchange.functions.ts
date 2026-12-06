import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  ALLOWED_DOCUMENT_TYPES,
  DOCUMENT_BUCKET,
  MAX_DOCUMENT_BYTES,
} from "@/lib/mission-exchange";

const missionInput = z.object({ mission_id: z.string().uuid() });

/** Messages and documents of one request. Row-level rules decide what this caller may read. */
export const listExchange = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(missionInput)
  .handler(async ({ data, context }) => {
    const [messages, documents] = await Promise.all([
      context.supabase
        .from("mission_messages")
        .select("id, author_role, body, created_at")
        .eq("mission_id", data.mission_id)
        .order("created_at", { ascending: true })
        .limit(200),
      context.supabase
        .from("mission_documents")
        .select("id, file_name, size_bytes, created_at")
        .eq("mission_id", data.mission_id)
        .order("created_at", { ascending: true })
        .limit(100),
    ]);
    if (messages.error || documents.error) throw new Error("Impossible de charger les échanges.");
    return { messages: messages.data, documents: documents.data };
  });

export const sendMissionMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(missionInput.extend({ body: z.string().trim().min(1).max(4000) }))
  .handler(async ({ data, context }) => {
    // The owner of the request writes as the client; anyone else must hold the reviewer role,
    // which the database checks again before accepting a message written for the firm.
    const { data: mission } = await context.supabase
      .from("missions")
      .select("user_id")
      .eq("id", data.mission_id)
      .maybeSingle();
    if (!mission) throw new Error("Demande introuvable.");
    const { error } = await context.supabase.from("mission_messages").insert({
      mission_id: data.mission_id,
      author_id: context.userId,
      author_role: mission.user_id === context.userId ? "client" : "cabinet",
      body: data.body,
    });
    if (error) throw new Error("Votre message n’a pas pu être envoyé.");
    return { ok: true };
  });

export const recordMissionDocument = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    missionInput.extend({
      file_name: z.string().trim().min(1).max(200),
      storage_path: z.string().min(10).max(400),
      size_bytes: z.number().int().positive().max(MAX_DOCUMENT_BYTES),
      content_type: z.enum(ALLOWED_DOCUMENT_TYPES),
    }),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("mission_documents")
      .insert({ ...data, user_id: context.userId });
    if (error) throw new Error("Le document n’a pas pu être enregistré.");
    return { ok: true };
  });

/** Short-lived private link to one document the caller is allowed to read. */
export const getMissionDocumentLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ document_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: doc } = await context.supabase
      .from("mission_documents")
      .select("storage_path")
      .eq("id", data.document_id)
      .maybeSingle();
    if (!doc) throw new Error("Document introuvable.");
    const { data: link, error } = await context.supabase.storage
      .from(DOCUMENT_BUCKET)
      .createSignedUrl(doc.storage_path, 300);
    if (error || !link) throw new Error("Le document n’a pas pu être ouvert.");
    return { url: link.signedUrl };
  });
