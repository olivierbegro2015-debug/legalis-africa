import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { PROSPECT_STATUSES } from "@/lib/prospects";

const FIELDS = "id, company, contact_name, phone, email, source, need, status, next_action, next_action_on, notes, created_at, updated_at";

/** The firm's prospects. Row-level rules return nothing to anyone but a reviewer. */
export const listProspects = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: role } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "reviewer")
      .maybeSingle();
    if (!role) return { allowed: false as const, prospects: [] };
    const { data, error } = await context.supabase.from("prospects").select(FIELDS).order("created_at", { ascending: false }).limit(500);
    if (error) throw new Error("Impossible de charger les prospects.");
    return { allowed: true as const, prospects: data };
  });

const prospectInput = z.object({
  id: z.string().uuid().optional(),
  company: z.string().trim().min(1).max(160),
  contact_name: z.string().trim().max(160),
  phone: z.string().trim().max(40),
  email: z.union([z.literal(""), z.email().max(200)]),
  source: z.string().trim().max(120),
  need: z.string().trim().max(1000),
  status: z.enum(PROSPECT_STATUSES),
  next_action: z.string().trim().max(300),
  next_action_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  notes: z.string().trim().max(2000),
});

export const saveProspect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(prospectInput)
  .handler(async ({ data, context }) => {
    const { id, ...fields } = data;
    const { data: rows, error } = id
      ? await context.supabase.from("prospects").update({ ...fields, updated_at: new Date().toISOString() }).eq("id", id).select("id")
      : await context.supabase.from("prospects").insert({ ...fields, created_by: context.userId }).select("id");
    if (error || !rows?.length) throw new Error("Le prospect n’a pas pu être enregistré.");
    return { ok: true };
  });
