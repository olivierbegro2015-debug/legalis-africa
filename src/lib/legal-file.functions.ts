import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { LEGAL_FORMS } from "@/lib/legal-file";

const FIELDS = "id, company, legal_form, share_capital, rccm, manager, fiscal_year_end_month, updated_at";

export const listLegalFiles = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("legal_files")
      .select(FIELDS)
      .eq("user_id", context.userId)
      .order("company")
      .limit(50);
    if (error) throw new Error("Impossible de charger votre dossier juridique.");
    return data;
  });

export const saveLegalFile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      id: z.string().uuid().nullable(),
      company: z.string().trim().min(1).max(180),
      legal_form: z.enum(LEGAL_FORMS),
      share_capital: z.number().int().min(0).max(1e15).nullable(),
      rccm: z.string().trim().max(80),
      manager: z.string().trim().max(180),
      fiscal_year_end_month: z.number().int().min(1).max(12),
    }),
  )
  .handler(async ({ data, context }) => {
    const { id, ...fields } = data;
    // Row-level rules keep both writes on the caller's own companies.
    const query = id
      ? context.supabase
          .from("legal_files")
          .update({ ...fields, updated_at: new Date().toISOString() })
          .eq("id", id)
          .select("id")
      : context.supabase
          .from("legal_files")
          .insert({ ...fields, user_id: context.userId })
          .select("id");
    const { data: rows, error } = await query;
    if (error?.code === "23505") throw new Error("Cette entreprise a déjà une fiche juridique.");
    if (error || !rows?.length) throw new Error("La fiche juridique n’a pas pu être enregistrée.");
    return { ok: true };
  });

/** Every client's legal file, for the firm, read-only. Row-level rules return nothing to anyone else. */
export const listFirmLegalFiles = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: role } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "reviewer")
      .maybeSingle();
    if (!role) return { allowed: false as const, files: [] };
    const { data, error } = await context.supabase
      .from("legal_files")
      .select(FIELDS)
      .order("company")
      .limit(500);
    if (error) throw new Error("Impossible de charger les fiches juridiques.");
    return { allowed: true as const, files: data };
  });
