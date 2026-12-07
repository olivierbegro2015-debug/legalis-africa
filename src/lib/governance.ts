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

/**
 * Days before a meeting by which its notice should have gone out. An indicative marker only:
 * the firm confirms the real notice period for the company's form and articles.
 */
export const CONVOCATION_DAYS = 15;

const CONVENED = new Set<string>([DECISION_KINDS[0], DECISION_KINDS[1], DECISION_KINDS[4]]);
/** Meetings that people are called to; a sole partner's or a manager's decision has no notice. */
export const needsConvocation = (kind: string) => CONVENED.has(kind);

export type ConvocationStatus = "Convocation envoyée" | "Convocation à envoyer" | "Repère d’envoi dépassé";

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

/** The indicative day by which the notice of a meeting should be sent. */
export const convocationDeadline = (decisionDate: string) =>
  new Date(new Date(`${decisionDate}T00:00:00Z`).getTime() - CONVOCATION_DAYS * DAY);

/** Where the notice of a meeting stands, from the dates alone. None when the decision has no notice or the meeting is past. */
export function convocationStatus(
  d: { kind: string; decision_date: string; minutes_done: boolean; convocation_sent_on: string | null },
  today: Date,
): ConvocationStatus | null {
  if (!needsConvocation(d.kind)) return null;
  if (d.convocation_sent_on) return "Convocation envoyée";
  if (decisionStatus(d.decision_date, d.minutes_done, today) !== "Réunion à venir") return null;
  return convocationDeadline(d.decision_date).getTime() < utcDay(today)
    ? "Repère d’envoi dépassé"
    : "Convocation à envoyer";
}

/** What the client should do next about their decisions: send a notice, prepare a meeting coming up, or have missing minutes drawn up. */
export function governanceActions(
  decisions: {
    id: string;
    title: string;
    kind: string;
    decision_date: string;
    minutes_done: boolean;
    convocation_sent_on: string | null;
  }[],
  today: Date,
): { key: string; kind: string; detail: string; date: Date }[] {
  const actions = [];
  for (const d of decisions) {
    const date = new Date(`${d.decision_date}T00:00:00Z`);
    const status = decisionStatus(d.decision_date, d.minutes_done, today);
    if (status === "Procès-verbal à établir") {
      actions.push({ key: d.id, kind: "Procès-verbal à établir", detail: d.title, date });
    } else if (status === "Réunion à venir" && date.getTime() - utcDay(today) <= PREPARE_DAYS * DAY) {
      // The notice comes first: once it is recorded as sent, the meeting itself is what remains to prepare.
      const notice = convocationStatus(d, today);
      if (notice && notice !== "Convocation envoyée") {
        actions.push({ key: d.id, kind: "Convocation à envoyer", detail: d.title, date: convocationDeadline(d.decision_date) });
      } else {
        actions.push({ key: d.id, kind: "Réunion à préparer", detail: d.title, date });
      }
    }
  }
  return actions;
}

export const PRESENCES = ["Présent", "Représenté", "Absent"] as const;

export type Resolution = {
  title: string;
  body: string;
  votes_for: number | null;
  votes_against: number | null;
  abstentions: number | null;
};

/** Counts only: missing votes never become zeros and no majority or adoption is inferred. */
export function voteSummary(r: Pick<Resolution, "votes_for" | "votes_against" | "abstentions">) {
  if (r.votes_for === null || r.votes_against === null || r.abstentions === null) return null;
  const total = r.votes_for + r.votes_against + r.abstentions;
  return { total, percentFor: total > 0 ? Math.round(r.votes_for * 1000 / total) / 10 : null };
}

/**
 * What an attendance sheet adds up to: who came, and the share of the capital present or represented.
 * A count only — whether the quorum is met depends on the company's form and articles, which the firm checks.
 */
export function attendanceSummary(entries: { presence: string; shares: number | null }[]) {
  const count = (presence: string) => entries.filter((e) => e.presence === presence).length;
  const sum = (rows: typeof entries) => rows.reduce((total, e) => total + (e.shares ?? 0), 0);
  const totalShares = sum(entries);
  const heldShares = sum(entries.filter((e) => e.presence !== "Absent"));
  return {
    present: count("Présent"),
    represented: count("Représenté"),
    absent: count("Absent"),
    heldShares,
    totalShares,
    percent: totalShares > 0 ? Math.round((heldShares * 1000) / totalShares) / 10 : null,
  };
}

/** The participants of the latest other meeting of the same company, to start a new sheet from: everyone present again. */
export function reusableAttendance<E extends { position: number }>(
  decisions: { id: string; company: string; decision_date: string; governance_attendance: E[] }[],
  current: { id: string; company: string },
) {
  const source = decisions
    .filter((d) => d.id !== current.id && d.company === current.company && d.governance_attendance.length > 0)
    .sort((a, b) => b.decision_date.localeCompare(a.decision_date))[0];
  return source ? [...source.governance_attendance].sort((a, b) => a.position - b.position) : [];
}

/** Most people a notice of meeting can be emailed to in one go. */
export const MAX_CONVOCATION_RECIPIENTS = 30;

/**
 * The addresses typed for a notice of meeting: one per line, comma or semicolon, lower-cased, each once.
 * Null when any entry is not an address, or when there are none or too many: nothing is sent on a doubt.
 */
export function convocationRecipients(text: string): string[] | null {
  const entries = text.split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter(Boolean);
  const unique = [...new Set(entries)];
  if (unique.length === 0 || unique.length > MAX_CONVOCATION_RECIPIENTS) return null;
  return unique.every((e) => e.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) ? unique : null;
}
