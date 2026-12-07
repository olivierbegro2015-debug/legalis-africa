import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { draftSummaryRecord } from "@/lib/mission-summary";
import { summarizeMission } from "@/lib/mission-summary.server";
import { alertFirm } from "@/lib/firm-alerts.server";
import { services } from "@/lib/catalog";
import { CANCELLED, MEETING_MODES, OPEN_FOR_CLIENT, isRepeatedRequest } from "@/lib/mission-rules";
export const listMissions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("missions")
      .select("*, mission_events(id, label, created_at), mission_documents(count)")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error("Impossible de charger vos demandes.");
    return data;
  });
export const createMission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      service_slug: z.string().min(1).max(120),
      title: z.string().trim().min(3).max(180),
      company: z.string().trim().max(180),
      description: z.string().trim().min(10).max(5000),
      // Optional wish for a remote meeting; the firm confirms it, nothing is booked automatically.
      preferred_slot: z.string().datetime().nullable().default(null),
      meeting_mode: z.enum(MEETING_MODES).nullable().default(null),
    }),
  )
  .handler(async ({ data, context }) => {
    // The same request sent twice in a short time is answered with the one already saved:
    // no second folder, no second alert to the firm.
    const { data: recent } = await context.supabase
      .from("missions")
      .select("*")
      .eq("user_id", context.userId)
      .eq("service_slug", data.service_slug)
      .order("created_at", { ascending: false })
      .limit(5);
    const repeated = (recent ?? []).find((saved) => isRepeatedRequest(data, saved, new Date()));
    if (repeated) return repeated;
    const { data: mission, error } = await context.supabase
      .from("missions")
      .insert({ ...data, user_id: context.userId, status: "à qualifier" })
      .select()
      .single();
    if (error) throw new Error("Votre demande n’a pas pu être enregistrée.");
    // The request is saved; its triage summary is a draft a designated reviewer must confirm.
    // A summary failure never blocks the client's request: the reviewer can generate it again.
    try {
      const record = draftSummaryRecord(await summarizeMission(mission));
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { error: summaryError } = await supabaseAdmin
        .from("mission_summaries")
        .upsert({ mission_id: mission.id, ...record }, { onConflict: "mission_id" });
      if (summaryError) console.error("mission summary not saved", summaryError.message);
    } catch (summaryFailure) {
      console.error("mission summary failed", summaryFailure);
    }
    await alertFirm(
      `mission-${mission.id}`,
      `Nouvelle demande de mission ${mission.reference}`,
      [
        `Prestation : ${services.find((x) => x.slug === mission.service_slug)?.title ?? mission.service_slug}`,
        `Entreprise : ${mission.company || "non renseignée"}`,
        `Objet : ${mission.title}`,
      ],
      "/tri",
    );
    return mission;
  });

// The database only lets a client touch their own request while it is still "à qualifier";
// an update that matches no row means the firm has already taken it in charge.
export const completeMission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({ mission_id: z.string().uuid(), description: z.string().trim().min(10).max(5000) }),
  )
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("missions")
      .update({ description: data.description })
      .eq("id", data.mission_id)
      .eq("user_id", context.userId)
      .eq("status", OPEN_FOR_CLIENT)
      .select("id");
    if (error) throw new Error("Votre demande n’a pas pu être complétée.");
    return { ok: Boolean(rows?.length) };
  });

export const cancelMission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ mission_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("missions")
      .update({ status: CANCELLED })
      .eq("id", data.mission_id)
      .eq("user_id", context.userId)
      .eq("status", OPEN_FOR_CLIENT)
      .select("id");
    if (error) throw new Error("Votre demande n’a pas pu être annulée.");
    return { ok: Boolean(rows?.length) };
  });
