import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getRequest } from "@tanstack/react-start/server";
import { confirmedAccountEmail, convocationLimitReached, DECISION_KINDS, decisionStatus, needsConvocation, PRESENCES } from "@/lib/governance";
import { agendaItems, frenchDay } from "@/lib/governance-documents";
import { sendTemplateEmail } from "@/lib/email-templates/send-email";

const FIELDS =
  "id, company, kind, title, decision_date, minutes_done, meeting_time, meeting_place, agenda, convener, convocation_sent_on, governance_attendance(position, name, capacity, shares, presence, proxy), governance_resolutions(position, title, body, votes_for, votes_against, abstentions)";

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

/** Replaces a meeting's attendance sheet in one step. Row-level rules keep it on the caller's own decisions. */
export const saveAttendance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      decision_id: z.string().uuid(),
      entries: z
        .array(
          z.object({
            name: z.string().trim().min(1).max(180),
            capacity: z.string().trim().max(120),
            shares: z.number().int().min(0).max(1_000_000_000_000).nullable(),
            presence: z.enum(PRESENCES),
            proxy: z.string().trim().max(180),
          }),
        )
        .max(100),
    }),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("save_attendance", {
      _decision_id: data.decision_id,
      _entries: data.entries.map((e) => ({ ...e, proxy: e.presence === "Représenté" ? e.proxy : "" })),
    });
    if (error) throw new Error("La feuille de présence n’a pas pu être enregistrée.");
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

export const saveResolutions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({
    decision_id: z.string().uuid(),
    entries: z.array(z.object({
      title: z.string().trim().min(1).max(180),
      body: z.string().trim().max(5000),
      votes_for: z.number().int().min(0).max(1_000_000_000_000).nullable(),
      votes_against: z.number().int().min(0).max(1_000_000_000_000).nullable(),
      abstentions: z.number().int().min(0).max(1_000_000_000_000).nullable(),
    })).max(100),
  }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("save_resolutions", {
      _decision_id: data.decision_id, _entries: data.entries,
    });
    if (error) throw new Error("Les résolutions n’ont pas pu être enregistrées.");
    return { ok: true };
  });

/** Client decisions, including completed meetings, for reviewer-only reading. */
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
      .order("decision_date")
      .limit(500);
    if (error) throw new Error("Impossible de charger les décisions.");
    return data;
  });

function bearerToken() {
  return getRequest()?.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
}

/**
 * Emails the notice of an upcoming meeting to the client's own account address, after their explicit confirmation.
 * The recipient is never chosen by the caller: the client forwards the notice to the people convened.
 */
export const sendConvocation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid(), confirmed: z.literal(true) }))
  .handler(async ({ data, context }) => {
    // The recipient is read from the sign-in service's own record, not from token claims: an address counts only
    // once its confirmation is recorded there.
    const { data: account, error: accountError } = await context.supabase.auth.getUser(bearerToken());
    if (accountError || !account.user || account.user.id !== context.userId) {
      console.error("convocation: account lookup failed", accountError?.message ?? "no matching user");
      throw new Error("La convocation n’a pas pu être envoyée.");
    }
    const to = confirmedAccountEmail(account.user);
    if (!to) throw new Error("Confirmez d’abord l’adresse e-mail de votre compte pour recevoir la convocation.");
    const { data: d, error } = await context.supabase
      .from("governance_decisions")
      .select("id, company, kind, title, decision_date, minutes_done, meeting_time, meeting_place, agenda, convener")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error || !d) throw new Error("La convocation n’a pas pu être envoyée.");
    if (!needsConvocation(d.kind) || decisionStatus(d.decision_date, d.minutes_done, new Date()) !== "Réunion à venir")
      throw new Error("La convocation ne peut être envoyée que pour une réunion à venir.");
    const templateData = {
      company: d.company,
      kind: d.kind,
      day: frenchDay(d.decision_date),
      time: d.meeting_time.replace(":", " h "),
      place: d.meeting_place,
      agenda: agendaItems(d),
      convener: d.convener,
    };
    // Every send is recorded and counted in one step before it leaves; a refused or failed one is taken back out.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: counted, error: countError } = await supabaseAdmin
      .rpc("record_convocation_send", { _user_id: context.userId, _decision_id: d.id })
      .single();
    if (countError || !counted) {
      console.error("convocation: send not recorded", countError?.message ?? "no row");
      throw new Error("La convocation n’a pas pu être envoyée.");
    }
    const release = () => supabaseAdmin.from("convocation_sends").delete().eq("id", counted.send_id);
    const reached = convocationLimitReached({ meeting: counted.meeting_count, day: counted.day_count });
    if (reached) {
      await release();
      throw new Error(
        reached === "meeting"
          ? "Cette convocation a déjà été envoyée 3 fois : la limite pour une réunion est atteinte."
          : "Vous avez atteint la limite de 10 envois de convocations par 24 heures. Réessayez plus tard.",
      );
    }
    let sent = false;
    try {
      // No fixed key: the only recipient is the caller, and a failed send must stay retryable.
      const result = await sendTemplateEmail("convocation", to, { templateData });
      sent = result.sent;
    } catch (sendError) {
      console.error("convocation not sent", sendError instanceof Error ? sendError.message : sendError);
    }
    if (!sent) {
      await release();
      console.error("convocation: send refused for the account address");
      throw new Error("La convocation n’a pas pu être envoyée.");
    }
    // The sending date stays the client's own entry: this email reaches only them, not the people convened.
    return { sent: true };
  });
