import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { FISCAL_FOLDER_SLUG, FISCAL_KINDS, isFiscalDueDate, PERIODICITIES } from "@/lib/fiscalis";

const FIELDS =
  "id, user_id, company, kind, periodicity, due_day, due_month, created_at, fiscal_filings(id, due_date, declared_on, reviewed_at)";
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** The signed-in client's tax obligations, their declarations and the folder that holds their tax documents. */
export const listFiscal = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [obligations, folder] = await Promise.all([
      context.supabase
        .from("fiscal_obligations")
        .select(FIELDS)
        .eq("user_id", context.userId)
        .order("created_at")
        .limit(100),
      context.supabase
        .from("missions")
        .select("id")
        .eq("user_id", context.userId)
        .eq("service_slug", FISCAL_FOLDER_SLUG)
        .order("created_at")
        .limit(1),
    ]);
    if (obligations.error || folder.error) throw new Error("Impossible de charger votre suivi fiscal.");
    return { obligations: obligations.data, folderId: folder.data[0]?.id ?? null };
  });

export const saveFiscalObligation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      id: z.string().uuid().nullable(),
      company: z.string().trim().max(180),
      kind: z.enum(FISCAL_KINDS),
      periodicity: z.enum(PERIODICITIES),
      due_day: z.number().int().min(1).max(28),
      due_month: z.number().int().min(1).max(12),
    }),
  )
  .handler(async ({ data, context }) => {
    const { id, ...fields } = data;
    // Row-level rules keep both writes on the caller's own obligations.
    const { data: rows, error } = id
      ? await context.supabase
          .from("fiscal_obligations")
          .update({ ...fields, updated_at: new Date().toISOString() })
          .eq("id", id)
          .select("id")
      : await context.supabase
          .from("fiscal_obligations")
          .insert({ ...fields, user_id: context.userId })
          .select("id");
    if (error || !rows?.length) throw new Error("L’obligation n’a pas pu être enregistrée.");
    // The documents folder opens on its own with the first obligation; a failure here never loses the obligation.
    const folder = await context.supabase.rpc("open_fiscal_folder", { _company: fields.company });
    if (folder.error) console.error("open_fiscal_folder failed", folder.error.message);
    return { ok: true };
  });

export const deleteFiscalObligation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("fiscal_obligations")
      .delete()
      .eq("id", data.id)
      .select("id");
    if (error || !rows?.length) throw new Error("L’obligation n’a pas pu être supprimée.");
    return { ok: true };
  });

/** The client records that a deadline was declared. Only a real deadline of their own obligation is accepted. */
export const declareFiscalFiling = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ obligation_id: z.string().uuid(), due_date: isoDate, declared_on: isoDate }))
  .handler(async ({ data, context }) => {
    const failed = "La déclaration n’a pas pu être enregistrée.";
    const { data: o } = await context.supabase
      .from("fiscal_obligations")
      .select("periodicity, due_day, due_month, created_at")
      .eq("id", data.obligation_id)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!o || !isFiscalDueDate(o, data.due_date)) throw new Error(failed);
    if (data.declared_on > new Date().toISOString().slice(0, 10)) {
      throw new Error("La date de déclaration ne peut pas être dans le futur.");
    }
    const { error } = await context.supabase.from("fiscal_filings").insert({
      obligation_id: data.obligation_id,
      user_id: context.userId,
      due_date: data.due_date,
      declared_on: data.declared_on,
    });
    if (error) throw new Error(failed);
    return { ok: true };
  });

/** The client takes back a declaration; row-level rules refuse it once the firm has verified it. */
export const withdrawFiscalFiling = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("fiscal_filings")
      .delete()
      .eq("id", data.id)
      .select("id");
    if (error || !rows?.length) throw new Error("La déclaration n’a pas pu être retirée.");
    return { ok: true };
  });

/** Every client's tax obligations and documents folder, for the firm. Row-level rules return nothing to anyone else. */
export const listFirmFiscal = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: role } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "reviewer")
      .maybeSingle();
    if (!role) return [];
    const [obligations, folders] = await Promise.all([
      context.supabase.from("fiscal_obligations").select(FIELDS).order("created_at").limit(500),
      context.supabase
        .from("missions")
        .select("id, user_id")
        .eq("service_slug", FISCAL_FOLDER_SLUG)
        .order("created_at", { ascending: false })
        .limit(500),
    ]);
    if (obligations.error || folders.error) throw new Error("Impossible de charger le suivi fiscal.");
    const folderOf = new Map(folders.data.map((f) => [f.user_id, f.id]));
    return obligations.data.map((o) => ({ ...o, folderId: folderOf.get(o.user_id) ?? null }));
  });

/** The firm marks a client's declaration as verified; the database checks the caller's role and sets the mark once. */
export const reviewFiscalFiling = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: done, error } = await context.supabase.rpc("review_fiscal_filing", { _filing_id: data.id });
    if (error || !done) throw new Error("La déclaration n’a pas pu être vérifiée.");
    return { ok: true };
  });
