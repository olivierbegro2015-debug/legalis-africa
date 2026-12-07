// A client's register of company meetings and decisions. Safe to use in the browser.
export const DECISION_KINDS = [
  "Assemblée générale ordinaire",
  "Assemblée générale extraordinaire",
  "Décision de l’associé unique",
  "Décision de la gérance",
  "Conseil d’administration",
  "Autre décision",
] as const;

/** A meeting this close is flagged so it can be prepared. */
export const PREPARE_DAYS = 30;

export type DecisionStatus = "Réunion à venir" | "Procès-verbal à établir" | "Procès-verbal établi";

const DAY = 86_400_000;
const utcDay = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());

/** Where a decision stands, from its date and whether its minutes exist: nothing is typed in by hand. */
export function decisionStatus(decisionDate: string, minutesDone: boolean, today: Date): DecisionStatus {
  if (minutesDone) return "Procès-verbal établi";
  return new Date(`${decisionDate}T00:00:00Z`).getTime() > utcDay(today)
    ? "Réunion à venir"
    : "Procès-verbal à établir";
}

/** What the client should do next about their decisions: prepare a meeting coming up, or have missing minutes drawn up. */
export function governanceActions(
  decisions: { id: string; title: string; decision_date: string; minutes_done: boolean }[],
  today: Date,
): { key: string; kind: string; detail: string; date: Date }[] {
  const actions = [];
  for (const d of decisions) {
    const date = new Date(`${d.decision_date}T00:00:00Z`);
    const status = decisionStatus(d.decision_date, d.minutes_done, today);
    if (status === "Procès-verbal à établir") {
      actions.push({ key: d.id, kind: "Procès-verbal à établir", detail: d.title, date });
    } else if (status === "Réunion à venir" && date.getTime() - utcDay(today) <= PREPARE_DAYS * DAY) {
      actions.push({ key: d.id, kind: "Réunion à préparer", detail: d.title, date });
    }
  }
  return actions;
}
