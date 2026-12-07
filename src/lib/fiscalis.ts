// FISCALIS 360: a client's tax compliance calendar. Pure rules, safe to use in the browser.
export const FISCAL_KINDS = [
  "TVA",
  "Impôt sur les bénéfices",
  "Impôts et retenues sur salaires",
  "Cotisations sociales",
  "Patente",
  "Impôt foncier",
  "États financiers annuels",
  "Autre obligation fiscale",
] as const;
export const PERIODICITIES = ["Mensuelle", "Trimestrielle", "Annuelle"] as const;
export type Periodicity = (typeof PERIODICITIES)[number];

/** Day of the month assumed when the client gives none: an early one, so the reminder comes early rather than late. */
export const DEFAULT_DUE_DAY = 10;
/** A deadline closer than this is flagged for preparation. */
export const FISCAL_WATCH_DAYS = 15;
/** The request folder that carries a client's tax documents and messages. */
export const FISCAL_FOLDER_SLUG = "fiscalis-360";

export type FiscalRule = { periodicity: string; due_day: number; due_month: number; created_at: string };
export type FiscalStatus = "Dépassée" | "À préparer" | "À venir";

const DAY = 86_400_000;
const utcDay = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Whether the obligation falls due in this month (1–12): every month, every third month from its first one, or once a year. */
function dueInMonth(o: FiscalRule, month: number) {
  if (o.periodicity === "Mensuelle") return true;
  if (o.periodicity === "Trimestrielle") return (((month - o.due_month) % 3) + 3) % 3 === 0;
  return month === o.due_month;
}

/** True when the date (YYYY-MM-DD) is one of the obligation's due dates since the client recorded it. */
export function isFiscalDueDate(o: FiscalRule, date: string): boolean {
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || iso(d.getTime()) !== date) return false;
  return (
    d.getUTCDate() === o.due_day &&
    dueInMonth(o, d.getUTCMonth() + 1) &&
    d.getTime() >= utcDay(new Date(o.created_at))
  );
}

/**
 * The deadlines still to declare, worked out from the rule the client typed in: every missed one since the
 * obligation was recorded (twelve at most) and the next one coming. Indicative only — the tax calendar
 * published by the administration prevails and the firm confirms on review.
 */
export function fiscalDeadlines(
  o: FiscalRule,
  declared: readonly string[],
  today: Date,
): { date: string; status: FiscalStatus }[] {
  const now = utcDay(today);
  const created = new Date(o.created_at);
  const done = new Set(declared);
  const missed: { date: string; status: FiscalStatus }[] = [];
  let year = created.getUTCFullYear();
  let month = created.getUTCMonth() + 1;
  // Ten years of months is far beyond any real gap; the loop normally ends at the next deadline.
  for (let i = 0; i < 120; i++) {
    const due = Date.UTC(year, month - 1, o.due_day);
    if (dueInMonth(o, month) && due >= utcDay(created) && !done.has(iso(due))) {
      if (due < now) missed.push({ date: iso(due), status: "Dépassée" });
      else {
        const status: FiscalStatus = due - now <= FISCAL_WATCH_DAYS * DAY ? "À préparer" : "À venir";
        return [...missed.slice(-12), { date: iso(due), status }];
      }
    }
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return missed.slice(-12);
}

/** What the client should do about their taxes, on its own from the calendar: deadlines missed or coming up. */
export function fiscalActions(
  obligations: (FiscalRule & { id: string; kind: string; fiscal_filings: { due_date: string }[] })[],
  today: Date,
): { key: string; kind: string; detail: string; date: Date }[] {
  const actions = [];
  for (const o of obligations) {
    const declared = o.fiscal_filings.map((f) => f.due_date);
    for (const d of fiscalDeadlines(o, declared, today)) {
      if (d.status === "À venir") continue;
      actions.push({
        key: `${o.id}-${d.date}`,
        kind: d.status === "Dépassée" ? "Échéance fiscale dépassée" : "Échéance fiscale à préparer",
        detail: o.kind,
        date: new Date(`${d.date}T00:00:00Z`),
      });
    }
  }
  return actions;
}
