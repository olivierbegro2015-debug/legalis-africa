import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { DECISION_KINDS } from "@/lib/governance";

const FIELDS =
  "id, company, kind, title, decision_date, minutes_done, meeting_time, meeting_place, agenda, convener, convocation_sent_on";

export const listDecisions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("governance_decisions")
      .select(FIELDS)
      .eq("user_id", context.userId)
      .order("decision_date", { ascending: false })
      .limit(300);
    if (error) throw new Error("Impossible de charger vos décisions.");
    return data;
  });

export const saveDecision = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      id: z.string().uuid().nullable(),
      company: z.string().trim().max(180),
      kind: z.enum(DECISION_KINDS),
      title: z.string().trim().min(1).max(180),
      decision_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      minutes_done: z.boolean(),
      meeting_time: z.string().regex(/^(\d{2}:\d{2})?$/),
      meeting_place: z.string().trim().max(240),
      agenda: z.string().trim().max(3000),
      convener: z.string().trim().max(180),
      convocation_sent_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { id, ...fields } = data;
    // Row-level rules keep both writes on the caller's own decisions.
    const query = id
      ? context.supabase
          .from("governance_decisions")
          .update({ ...fields, updated_at: new Date().toISOString() })
          .eq("id", id)
          .select("id")
      : context.supabase
          .from("governance_decisions")
          .insert({ ...fields, user_id: context.userId })
          .select("id");
    const { data: rows, error } = await query;
    if (error || !rows?.length) throw new Error("La décision n’a pas pu être enregistrée.");
    return { ok: true };
  });

export const deleteDecision = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("governance_decisions")
      .delete()
      .eq("id", data.id)
      .select("id");
    if (error || !rows?.length) throw new Error("La décision n’a pas pu être supprimée.");
    return { ok: true };
  });

/** Every client's decisions still waiting for a meeting or for minutes, for the firm, read-only. Row-level rules return nothing to anyone else. */
export const listFirmDecisions = createServerFn({ method: "GET" })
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
      .from("governance_decisions")
      .select(FIELDS)
      .eq("minutes_done", false)
      .order("decision_date")
      .limit(500);
    if (error) throw new Error("Impossible de charger les décisions.");
    return data;
  });
