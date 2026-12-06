// Client-safe rules for mission summaries: an automatic summary is only ever a draft
// until a designated reviewer confirms it.
export type SummaryStatus = "à confirmer" | "confirmé" | "échec";

export function draftSummaryRecord(text: string | null) {
  const summary = (text ?? "").trim();
  return {
    summary,
    status: (summary ? "à confirmer" : "échec") as SummaryStatus,
    confirmed_by: null,
    confirmed_at: null,
  };
}

export function confirmedSummaryRecord(text: string, reviewerId: string, now: Date) {
  const summary = text.trim();
  if (summary.length < 10) throw new Error("Le résumé est trop court pour être confirmé.");
  return {
    summary,
    status: "confirmé" as SummaryStatus,
    confirmed_by: reviewerId,
    confirmed_at: now.toISOString(),
  };
}
