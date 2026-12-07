import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { CONTRACT_KINDS } from "@/lib/contracts";

const FIELDS = "id, company, title, counterparty, kind, start_date, end_date, notice_days, auto_renewal";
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

/** Every client's contracts that have an end date, for the firm, read-only. Row-level rules return nothing to anyone else. */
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
      .not("end_date", "is", null)
      .order("end_date")
      .limit(500);
    if (error) throw new Error("Impossible de charger les contrats.");
    return data;
  });
