/** A client may complete or cancel a request only while the firm has not taken it in charge. */
export const OPEN_FOR_CLIENT = "à qualifier";
export const CANCELLED = "annulé";
export const clientCanChange = (status: string) => status === OPEN_FOR_CLIENT;

/** Everything happens online: a consultation is held by video call or by phone. */
export const MEETING_MODES = ["visioconférence", "téléphone"] as const;

/** The wished slot as the instant to store, or null when empty, invalid or already past. */
export function meetingWish(local: string, now: Date): string | null {
  if (!local) return null;
  const when = new Date(local);
  if (Number.isNaN(when.getTime()) || when.getTime() <= now.getTime()) return null;
  return when.toISOString();
}
