/** Rules of the partner space. A partner is a portal account whose access request the firm accepted. */
export const PARTNER_ACTIVITIES = [
  "Banque ou établissement financier",
  "Expertise comptable",
  "Notariat",
  "Cabinet d’avocats",
  "Assurance",
  "Incubateur ou structure d’accompagnement",
  "Organisation professionnelle",
  "Autre activité",
] as const;

export const APPLICATION_STATUSES = ["à étudier", "acceptée", "refusée"] as const;
export const REFERRAL_STATUSES = ["reçue", "contactée", "devenue cliente", "sans suite"] as const;

export type PartnerAccess = "aucune demande" | (typeof APPLICATION_STATUSES)[number];

/** Where an account stands; only "acceptée" opens recommendations (the database enforces the same rule). */
export function partnerAccess(application: { status: string } | null | undefined): PartnerAccess {
  if (!application) return "aucune demande";
  return application.status === "acceptée" || application.status === "refusée"
    ? application.status
    : "à étudier";
}

export const canRefer = (application: { status: string } | null | undefined) =>
  partnerAccess(application) === "acceptée";

/** Only a real acceptance or withdrawal of existing access triggers a notice. */
export function partnerDecisionNotice(previous: string, next: "acceptée" | "refusée") {
  if (previous === next) return null;
  if (next === "acceptée") return "accepted" as const;
  return previous === "acceptée" ? ("revoked" as const) : null;
}

/** Figures of a partner's dashboard, counted from their real recommendations. */
export function referralCounts(referrals: readonly { status: string }[]) {
  const count = (...statuses: string[]) => referrals.filter((r) => statuses.includes(r.status)).length;
  return {
    total: referrals.length,
    open: count("reçue", "contactée"),
    converted: count("devenue cliente"),
  };
}
