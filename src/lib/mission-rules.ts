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

/** A request sent twice (double click, page sent again) within this delay is the same request, not a second one. */
export const DUPLICATE_WINDOW_MINUTES = 10;

type RequestText = { service_slug: string; title: string; company: string; description: string };
const same = (a: string, b: string) => a.trim() === b.trim();

/** True when `sent` repeats `saved`: same service and same texts, saved less than the delay ago and still open. */
export function isRepeatedRequest(
  sent: RequestText,
  saved: RequestText & { created_at: string; status: string },
  now: Date,
): boolean {
  const age = now.getTime() - new Date(saved.created_at).getTime();
  return (
    saved.status === OPEN_FOR_CLIENT &&
    age >= 0 &&
    age < DUPLICATE_WINDOW_MINUTES * 60_000 &&
    sent.service_slug === saved.service_slug &&
    same(sent.title, saved.title) &&
    same(sent.company, saved.company) &&
    same(sent.description, saved.description)
  );
}
