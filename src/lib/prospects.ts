/** Prospect follow-up for the firm. Pure rules; safe in the browser. */
export const PROSPECT_STATUSES = ["nouveau", "contacté", "rendez-vous", "proposition envoyée", "gagné", "perdu"] as const;
export type ProspectStatus = (typeof PROSPECT_STATUSES)[number];
export const CLOSED_PROSPECT = ["gagné", "perdu"];

/** Usual next step offered when none is written; the firm can always type its own. */
const SUGGESTED: Record<string, string> = {
  nouveau: "Premier contact",
  contacté: "Proposer un rendez-vous",
  "rendez-vous": "Envoyer la proposition",
  "proposition envoyée": "Relancer sur la proposition",
};
export const suggestedAction = (status: string): string => SUGGESTED[status] ?? "";

export type ActionState = "en retard" | "aujourd’hui" | "à venir" | "à planifier" | "clos";

/** Where the next action stands: closed prospects need none; an open one without a date must be planned. */
export function actionState(p: { status: string; next_action_on: string | null }, today: Date): ActionState {
  if (CLOSED_PROSPECT.includes(p.status)) return "clos";
  if (!p.next_action_on) return "à planifier";
  const day = today.toISOString().slice(0, 10);
  return p.next_action_on < day ? "en retard" : p.next_action_on === day ? "aujourd’hui" : "à venir";
}

const ORDER: ActionState[] = ["en retard", "aujourd’hui", "à planifier", "à venir", "clos"];

/** Open prospects first, the most urgent action on top; closed ones last. */
export function sortProspects<T extends { status: string; next_action_on: string | null; company: string }>(rows: T[], today: Date): T[] {
  return [...rows].sort((a, b) => {
    const diff = ORDER.indexOf(actionState(a, today)) - ORDER.indexOf(actionState(b, today));
    if (diff) return diff;
    return (a.next_action_on ?? "").localeCompare(b.next_action_on ?? "") || a.company.localeCompare(b.company, "fr");
  });
}

export function prospectOverview(rows: { status: string; next_action_on: string | null }[], today: Date) {
  const states = rows.map((r) => actionState(r, today));
  return {
    open: states.filter((s) => s !== "clos").length,
    late: states.filter((s) => s === "en retard").length,
    toPlan: states.filter((s) => s === "à planifier").length,
    won: rows.filter((r) => r.status === "gagné").length,
  };
}
