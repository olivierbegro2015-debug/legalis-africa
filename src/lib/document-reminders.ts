/** Rhythm of reminders for pieces the firm still waits for. Pure; the owner chose 3, 7 and 14 days, then stop. */
export const REMINDER_DAYS = [3, 7, 14] as const;
export const PENDING_ITEM_STATUSES = ["attendu", "manquant"];

/** Whole days since the pieces were requested. */
export function daysSince(requestedAt: string, now: Date): number {
  const elapsed = now.getTime() - new Date(requestedAt).getTime();
  return Number.isFinite(elapsed) && elapsed > 0 ? Math.floor(elapsed / 86_400_000) : 0;
}

/**
 * The reminder to send now (1, 2 or 3), or null. Only the highest rank reached is sent, never an
 * earlier one afterwards, and nothing follows the third.
 */
export function reminderStep(days: number, sentSteps: number[]): number | null {
  let reached = 0;
  REMINDER_DAYS.forEach((threshold, i) => {
    if (days >= threshold) reached = i + 1;
  });
  const lastSent = sentSteps.length ? Math.max(...sentSteps) : 0;
  return reached > lastSent ? reached : null;
}

export function isLastReminder(step: number): boolean {
  return step === REMINDER_DAYS.length;
}

type Candidate = { userId: string; requestedAt: string; step: number };

/** One e-mail per client and per run: the oldest request first; the others wait for the next day. */
export function onePerClient<T extends Candidate>(candidates: T[], recentlyReminded: Set<string>): T[] {
  const chosen = new Map<string, T>();
  for (const c of candidates) {
    if (recentlyReminded.has(c.userId)) continue;
    const current = chosen.get(c.userId);
    if (!current || c.requestedAt < current.requestedAt) chosen.set(c.userId, c);
  }
  return [...chosen.values()];
}
