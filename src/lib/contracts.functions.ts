import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  CONTRACT_KINDS,
  MAX_SIGNED_COPY_BYTES,
  SIGNATURE_STATEMENT,
  SIGNED_COPY_BUCKET,
  SIGNED_COPY_TYPES,
  signatureRefusal,
} from "@/lib/contracts";

const FIELDS =
  "id, company, title, counterparty, kind, start_date, end_date, notice_days, auto_renewal, contract_documents(id, file_name, created_at, contract_signatures(signer_name, signer_capacity, signed_at, document_sha256))";
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable();

export const listContracts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("client_contracts")
      .select(FIELDS)
      .eq("user_id", context.userId)
      .order("end_date", { nullsFirst: false })
      .limit(200);
    if (error) throw new Error("Impossible de charger vos contrats.");
    return data;
  });

export const saveContract = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z
      .object({
        id: z.string().uuid().nullable(),
        company: z.string().trim().max(180),
        title: z.string().trim().min(1).max(180),
        counterparty: z.string().trim().max(180),
        kind: z.enum(CONTRACT_KINDS),
        start_date: isoDate,
        end_date: isoDate,
        notice_days: z.number().int().min(0).max(730),
        auto_renewal: z.boolean(),
      })
      .refine((c) => !c.start_date || !c.end_date || c.end_date >= c.start_date, {
        message: "La date de fin précède la date de début.",
      }),
  )
  .handler(async ({ data, context }) => {
    const { id, ...fields } = data;
    // Row-level rules keep both writes on the caller's own contracts.
    const query = id
      ? context.supabase
          .from("client_contracts")
          .update({ ...fields, updated_at: new Date().toISOString() })
          .eq("id", id)
          .select("id")
      : context.supabase
          .from("client_contracts")
          .insert({ ...fields, user_id: context.userId })
          .select("id");
    const { data: rows, error } = await query;
    if (error || !rows?.length) throw new Error("Le contrat n’a pas pu être enregistré.");
    return { ok: true };
  });

export const deleteContract = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("client_contracts")
      .delete()
      .eq("id", data.id)
      .select("id");
    if (error || !rows?.length) throw new Error("Le contrat n’a pas pu être supprimé.");
    return { ok: true };
  });

/** Records a signed copy already placed in the caller's private folder. Row-level rules check the contract is theirs and the folder matches. */
export const recordSignedCopy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      contract_id: z.string().uuid(),
      file_name: z.string().trim().min(1).max(200),
      storage_path: z.string().min(10).max(400),
      size_bytes: z.number().int().positive().max(MAX_SIGNED_COPY_BYTES),
      content_type: z.enum(SIGNED_COPY_TYPES),
    }),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("contract_documents")
      .insert({ ...data, user_id: context.userId });
    if (error) throw new Error("Le contrat signé n’a pas pu être déposé.");
    return { ok: true };
  });

/**
 * Simple electronic signature of one deposited document by the contract's owner. Both confirmations must be true.
 * The file is read as the caller, its fingerprint is computed here, and only then is the signature written:
 * signed-in users have no write access to signatures, so a signature cannot be forged or altered from the browser.
 */
export const signContractDocument = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z
      .object({
        document_id: z.string().uuid(),
        signer_name: z.string().trim().max(120),
        signer_capacity: z.string().trim().max(120),
        read: z.boolean(),
        consent: z.boolean(),
      })
      .superRefine((d, ctx) => {
        const refusal = signatureRefusal({ name: d.signer_name, read: d.read, consent: d.consent });
        if (refusal) ctx.addIssue({ code: "custom", message: refusal });
      }),
  )
  .handler(async ({ data, context }) => {
    const failed = "Le document n’a pas pu être signé.";
    const { data: doc } = await context.supabase
      .from("contract_documents")
      .select("id, contract_id, storage_path")
      .eq("id", data.document_id)
      .maybeSingle();
    if (!doc) throw new Error(failed);
    // Only the contract's owner signs; the firm can read the document but never signs in the client's place.
    const { data: owned } = await context.supabase
      .from("client_contracts")
      .select("id")
      .eq("id", doc.contract_id)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!owned) throw new Error(failed);
    const { data: file, error: fileError } = await context.supabase.storage
      .from(SIGNED_COPY_BUCKET)
      .download(doc.storage_path);
    if (fileError || !file) throw new Error(failed);
    const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
    const sha256 = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("contract_signatures").insert({
      document_id: doc.id,
      contract_id: doc.contract_id,
      user_id: context.userId,
      signer_name: data.signer_name,
      signer_capacity: data.signer_capacity,
      statement: SIGNATURE_STATEMENT,
      document_sha256: sha256,
    });
    if (error) throw new Error(error.code === "23505" ? "Ce document est déjà signé." : failed);
    return { ok: true };
  });

/** Every client's contracts that have an end date or a signed copy, for the firm, read-only. Row-level rules return nothing to anyone else. */
export const listFirmContracts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: role } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "reviewer")
      .maybeSingle();
    if (!role) return [];
    const { data, error } = await context.supabase
      .from("client_contracts")
      .select(FIELDS)
      .order("end_date", { nullsFirst: false })
      .limit(500);
    if (error) throw new Error("Impossible de charger les contrats.");
    return data.filter((c) => c.end_date !== null || c.contract_documents.length > 0);
  });
