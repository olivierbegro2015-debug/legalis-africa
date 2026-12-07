import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ROLE_KEYS } from "@/lib/profitability";

/** Time recorded by the firm. Row-level rules return nothing to anyone but a reviewer. */
export const listTimeEntries = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("time_entries")
      .select("id, mission_id, role, minutes, worked_on, created_by")
      .order("created_at", { ascending: false })
      .limit(2000);
    if (error) throw new Error("Impossible de charger les temps passés.");
    return { me: context.userId, entries: data };
  });

export const addTimeEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({ mission_id: z.string().uuid(), role: z.enum(ROLE_KEYS), minutes: z.number().int().min(5).max(6000) }),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("time_entries")
      .insert({ mission_id: data.mission_id, role: data.role, minutes: data.minutes, created_by: context.userId });
    if (error) throw new Error("Le temps n’a pas pu être enregistré.");
    return { ok: true };
  });

export const removeTimeEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase.from("time_entries").delete().eq("id", data.id).select("id");
    if (error || !rows?.length) throw new Error("Cette saisie n’a pas pu être retirée.");
    return { ok: true };
  });
