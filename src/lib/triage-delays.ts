/** Delay control for the firm's triage page: how long requests have waited for qualification. Pure, computed from real rows only. */
export const WAITING_STATUS = "à qualifier";

type Row = { status: string; created_at: string };

/** Whole days a request has waited since it was received; 0 on the day it arrives. */
export function waitingDays(createdAt: string, now: Date): number {
  const elapsed = now.getTime() - new Date(createdAt).getTime();
  return Number.isFinite(elapsed) && elapsed > 0 ? Math.floor(elapsed / 86_400_000) : 0;
}

/** Number of requests still to qualify and the longest wait among them (null when none wait). */
export function delayOverview(rows: Row[], now: Date): { waiting: number; oldestDays: number | null } {
  const waits = rows.filter((r) => r.status === WAITING_STATUS).map((r) => waitingDays(r.created_at, now));
  return { waiting: waits.length, oldestDays: waits.length ? Math.max(...waits) : null };
}

/** French label for a wait, as shown to the firm. */
export function waitingLabel(days: number): string {
  if (days === 0) return "reçue aujourd’hui";
  return days === 1 ? "en attente depuis 1 jour" : `en attente depuis ${days} jours`;
}

/** Who is responsible for a request, as the signed-in member of the firm reads it. */
export function assignmentLabel(assignee: string | null | undefined, me: string): string {
  if (!assignee) return "Non affectée";
  return assignee === me ? "Affectée à vous" : "Affectée à un autre membre du cabinet";
}
