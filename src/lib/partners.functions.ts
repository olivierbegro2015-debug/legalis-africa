import { createServerFn } from "@tanstack/react-start";
import { confirmedAccountEmail } from "@/lib/governance";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { PARTNER_ACTIVITIES, REFERRAL_STATUSES, partnerDecisionNotice } from "@/lib/partners";
import { alertFirm } from "@/lib/firm-alerts.server";

const APPLICATION =
  "id, user_id, organisation, activity, contact_name, phone, country, email, message, status, decided_at, created_at";
const REFERRAL =
  "id, partner_id, company, contact_name, contact_phone, contact_email, need, service_slug, status, status_at, created_at";

/** The caller's own access request and recommendations. */
export const getPartnerSpace = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [application, referrals] = await Promise.all([
      context.supabase.from("partner_applications").select(APPLICATION).eq("user_id", context.userId).maybeSingle(),
      context.supabase
        .from("partner_referrals")
        .select(REFERRAL)
        .eq("partner_id", context.userId)
        .order("created_at", { ascending: false })
        .limit(200),
    ]);
    if (application.error || referrals.error) throw new Error("Impossible de charger votre espace partenaire.");
    return { application: application.data, referrals: referrals.data };
  });

export const applyAsPartner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      organisation: z.string().trim().min(1).max(180),
      activity: z.enum(PARTNER_ACTIVITIES),
      contact_name: z.string().trim().min(1).max(180),
      phone: z.string().trim().max(40),
      country: z.string().trim().max(80),
      message: z.string().trim().max(2000),
    }),
  )
  .handler(async ({ data, context }) => {
    const email = typeof context.claims["email"] === "string" ? context.claims["email"].slice(0, 254) : "";
    // The owner and the "à étudier" state come from the database, never from the caller.
    const { error } = await context.supabase.from("partner_applications").insert({ ...data, email });
    if (error?.code === "23505") throw new Error("Votre demande de partenariat est déjà enregistrée.");
    if (error) throw new Error("Votre demande de partenariat n’a pas pu être enregistrée.");
    await alertFirm(
      `partner-application-${context.userId}`,
      "Nouvelle demande de partenariat",
      [`Organisme : ${data.organisation}`, `Activité : ${data.activity}`, `Interlocuteur : ${data.contact_name}`],
      "/partenaires-cabinet",
    );
    return { ok: true };
  });

export const createReferral = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z
      .object({
        company: z.string().trim().min(1).max(180),
        contact_name: z.string().trim().min(1).max(180),
        contact_phone: z.string().trim().max(40),
        contact_email: z.union([z.literal(""), z.string().trim().email().max(254)]),
        need: z.string().trim().min(10).max(2000),
        service_slug: z.string().trim().max(80),
        consent: z.literal(true),
      })
      .refine((d) => d.contact_phone !== "" || d.contact_email !== ""),
  )
  .handler(async ({ data, context }) => {
    // Row-level rules refuse the insert unless the caller's access request is accepted.
    const { data: row, error } = await context.supabase.from("partner_referrals").insert(data).select("id").maybeSingle();
    if (error?.code === "42501") throw new Error("Seul un partenaire accepté peut recommander un client.");
    if (error || !row) throw new Error("La recommandation n’a pas pu être enregistrée.");
    await alertFirm(
      `partner-referral-${row.id}`,
      "Nouvelle recommandation d’un partenaire",
      [`Entreprise recommandée : ${data.company}`, "Coordonnées et besoin : dans l’espace du cabinet."],
      "/partenaires-cabinet",
    );
    return { ok: true };
  });

/** Every access request and recommendation, for the firm. Row-level rules return nothing to anyone else. */
export const listFirmPartners = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: role } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "reviewer")
      .maybeSingle();
    if (!role) return { allowed: false as const, applications: [], referrals: [] };
    const [applications, referrals] = await Promise.all([
      context.supabase.from("partner_applications").select(APPLICATION).order("created_at", { ascending: false }).limit(500),
      context.supabase.from("partner_referrals").select(REFERRAL).order("created_at", { ascending: false }).limit(500),
    ]);
    if (applications.error || referrals.error) throw new Error("Impossible de charger les partenaires.");
    return { allowed: true as const, applications: applications.data, referrals: referrals.data };
  });

/** The firm accepts or refuses an access request; it may change its decision later. Reviewer-only by row-level rules. */
export const decideApplication = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid(), status: z.enum(["acceptée", "refusée"]) }))
  .handler(async ({ data, context }) => {
    const { data: role, error: roleError } = await context.supabase
      .from("user_roles").select("role").eq("user_id", context.userId).eq("role", "reviewer").maybeSingle();
    if (roleError || !role) throw new Error("Cette décision est réservée au cabinet.");
    const { data: previous, error: readError } = await context.supabase
      .from("partner_applications").select("status, decided_at, user_id").eq("id", data.id).maybeSingle();
    if (readError || !previous) throw new Error("La demande de partenariat n’a pas pu être chargée.");
    // Also refused by the row-level rule: nobody decides on their own request.
    if (previous.user_id === context.userId) throw new Error("Vous ne pouvez pas décider de votre propre demande.");
    if (previous.status === data.status) return { ok: true, notification: "not_needed" as const };
    let update = context.supabase
      .from("partner_applications")
      .update({ status: data.status, decided_by: context.userId, decided_at: new Date().toISOString() })
      .eq("id", data.id).eq("status", previous.status);
    update = previous.decided_at ? update.eq("decided_at", previous.decided_at) : update.is("decided_at", null);
    // Use the conditional update so simultaneous clicks cannot send duplicate notices.
    const saved = await update.select("id, user_id, contact_name, organisation, decided_at").maybeSingle();
    if (saved.error || !saved.data) throw new Error("La décision n’a pas pu être enregistrée. Actualisez la page avant de réessayer.");
    const notice = partnerDecisionNotice(previous.status, data.status);
    if (!notice) return { ok: true, notification: "not_needed" as const };
    const { notifyPartnerDecision } = await import("@/lib/partner-notifications.server");
    // The notice goes to the applicant's own confirmed account address, read from the sign-in service: the address
    // typed or claimed on the application is never used as a recipient.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: account } = await supabaseAdmin.auth.admin.getUserById(saved.data.user_id);
    const email = confirmedAccountEmail(account?.user);
    if (!email) return { ok: true, notification: "failed" as const };
    const notification = await notifyPartnerDecision({ ...saved.data, email }, notice);
    return { ok: true, notification };
  });

export const setReferralStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid(), status: z.enum(REFERRAL_STATUSES) }))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("partner_referrals")
      .update({ status: data.status, status_by: context.userId, status_at: new Date().toISOString() })
      .eq("id", data.id)
      .select("id");
    if (error || !rows?.length) throw new Error("Le suivi n’a pas pu être enregistré.");
    return { ok: true };
  });
