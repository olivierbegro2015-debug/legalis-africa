import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ITEM_STATUSES, REPORT_PUBLISHED } from "@/lib/monthly-control";

const CONTROL_FIELDS =
  "id, user_id, mission_id, company, period, status, report, validated_at, monthly_control_items(id, position, domain, label, status, note)";

/** The signed-in client's monthly controls. The current month's campaign is opened first when the client is followed. */
export const listMyMonthlyControls = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await context.supabase.rpc("ensure_monthly_controls");
    const { data, error } = await context.supabase
      .from("monthly_controls")
      .select(CONTROL_FIELDS)
      .eq("user_id", context.userId)
      .order("period", { ascending: false })
      .limit(12);
    if (error) throw new Error("Impossible de charger vos contrôles mensuels.");
    return data;
  });

/** Every followed client's controls, for the firm. Row-level rules return nothing to anyone else. */
export const listFirmMonthlyControls = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: role } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "reviewer")
      .maybeSingle();
    if (!role) return { allowed: false as const, controls: [], followups: [] };
    await context.supabase.rpc("ensure_monthly_controls");
    const [controls, followups] = await Promise.all([
      context.supabase
        .from("monthly_controls")
        .select(CONTROL_FIELDS)
        .order("period", { ascending: false })
        .limit(200),
      context.supabase.from("monthly_followups").select("user_id, company, active").limit(500),
    ]);
    if (controls.error || followups.error) throw new Error("Impossible de charger le suivi mensuel.");
    return { allowed: true as const, controls: controls.data, followups: followups.data };
  });

export const startMonthlyFollowup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ mission_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("start_monthly_followup", {
      _mission_id: data.mission_id,
    });
    if (error) throw new Error("Le suivi mensuel n’a pas pu être ouvert.");
    return { ok: true };
  });

export const setMonthlyFollowupActive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ user_id: z.string().uuid(), active: z.boolean() }))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("monthly_followups")
      .update({ active: data.active })
      .eq("user_id", data.user_id)
      .select("user_id");
    if (error || !rows?.length) throw new Error("Le suivi n’a pas pu être modifié.");
    return { ok: true };
  });

export const checkMonthlyItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      item_id: z.string().uuid(),
      status: z.enum(ITEM_STATUSES),
      note: z.string().trim().max(500),
    }),
  )
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("monthly_control_items")
      .update({ status: data.status, note: data.note, updated_at: new Date().toISOString() })
      .eq("id", data.item_id)
      .select("id");
    if (error || !rows?.length) throw new Error("La pièce n’a pas pu être mise à jour.");
    return { ok: true };
  });

/** The report reaches the client only through this act: the reviewer who publishes it is recorded as its validator. */
export const publishMonthlyReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ control_id: z.string().uuid(), report: z.string().trim().min(20).max(8000) }))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("monthly_controls")
      .update({
        status: REPORT_PUBLISHED,
        report: data.report,
        validated_by: context.userId,
        validated_at: new Date().toISOString(),
      })
      .eq("id", data.control_id)
      .select("id");
    if (error || !rows?.length) throw new Error("Le rapport n’a pas pu être publié.");
    return { ok: true };
  });
