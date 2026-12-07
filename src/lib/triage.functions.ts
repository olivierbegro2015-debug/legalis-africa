import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { confirmedSummaryRecord, draftSummaryRecord } from "@/lib/mission-summary";
import { summarizeMission } from "@/lib/mission-summary.server";

async function isReviewer(context: { supabase: SupabaseClient<Database>; userId: string }) {
  const { data } = await context.supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", context.userId)
    .eq("role", "reviewer")
    .maybeSingle();
  return Boolean(data);
}

export const getReviewerAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => ({ reviewer: await isReviewer(context) }));

export const listTriage = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if (!(await isReviewer(context))) return { allowed: false as const, me: context.userId, missions: [] };
    const { data, error } = await context.supabase
      .from("missions")
      .select(
        "id, user_id, reference, title, company, service_slug, description, status, created_at, preferred_slot, meeting_mode, mission_summaries(summary, status, confirmed_at), mission_assignments(assignee)",
      )
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error("Impossible de charger les demandes à trier.");
    return { allowed: true as const, me: context.userId, missions: data };
  });

export const confirmSummary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ mission_id: z.string().uuid(), summary: z.string().min(10).max(3000) }))
  .handler(async ({ data, context }) => {
    if (!(await isReviewer(context))) throw new Error("Accès réservé à la personne chargée du tri.");
    const { data: rows, error } = await context.supabase
      .from("mission_summaries")
      .upsert(
        {
          mission_id: data.mission_id,
          ...confirmedSummaryRecord(data.summary, context.userId, new Date()),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "mission_id" },
      )
      .select("mission_id");
    if (error || !rows?.length) throw new Error("Le résumé n’a pas pu être confirmé.");
    return { ok: true };
  });

export const regenerateSummary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ mission_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    if (!(await isReviewer(context))) throw new Error("Accès réservé à la personne chargée du tri.");
    const { data: mission, error } = await context.supabase
      .from("missions")
      .select("title, company, service_slug, description")
      .eq("id", data.mission_id)
      .single();
    if (error || !mission) throw new Error("Demande introuvable.");
    const record = draftSummaryRecord(await summarizeMission(mission));
    const { error: saveError } = await context.supabase
      .from("mission_summaries")
      .upsert(
        { mission_id: data.mission_id, ...record, updated_at: new Date().toISOString() },
        { onConflict: "mission_id" },
      );
    if (saveError) throw new Error("Le résumé n’a pas pu être enregistré.");
    return { ok: record.status !== "échec" };
  });

/** A member of the firm takes a request for themselves, or gives it back; the database refuses assigning anyone else. */
export const assignMission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ mission_id: z.string().uuid(), take: z.boolean() }))
  .handler(async ({ data, context }) => {
    if (!(await isReviewer(context))) throw new Error("Accès réservé au cabinet.");
    const table = context.supabase.from("mission_assignments");
    const { data: rows, error } = data.take
      ? await table
          .upsert(
            { mission_id: data.mission_id, assignee: context.userId, assigned_by: context.userId, assigned_at: new Date().toISOString() },
            { onConflict: "mission_id" },
          )
          .select("mission_id")
      : await table.delete().eq("mission_id", data.mission_id).eq("assignee", context.userId).select("mission_id");
    if (error || !rows?.length) throw new Error("L’affectation n’a pas pu être enregistrée.");
    return { ok: true };
  });
