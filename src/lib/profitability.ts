/** Profitability per client for the firm. Pure; rates are the owner's grid (FCFA per hour), internal data never shown to clients. */
export const RATES = [
  { role: "assistant-administratif", label: "Assistant administratif", cost: 3_000, sale: 10_000 },
  { role: "assistant-comptable", label: "Assistant comptable", cost: 5_000, sale: 15_000 },
  { role: "comptable-confirme", label: "Comptable confirmé", cost: 8_000, sale: 25_000 },
  { role: "juriste-junior", label: "Juriste junior", cost: 10_000, sale: 30_000 },
  { role: "juriste-senior", label: "Juriste senior", cost: 15_000, sale: 50_000 },
  { role: "fiscaliste-senior", label: "Fiscaliste senior", cost: 15_000, sale: 50_000 },
  { role: "consultant-expert", label: "Consultant expert", cost: 20_000, sale: 75_000 },
  { role: "gerant", label: "Gérant – Direction générale", cost: 25_000, sale: 100_000 },
  { role: "traitement-automatise", label: "Traitement automatisé numérique", cost: 1_000, sale: 5_000 },
] as const;
export const ROLE_KEYS = RATES.map((r) => r.role) as [string, ...string[]];

type Entry = { mission_id: string; role: string; minutes: number };
type Mission = { id: string; user_id: string; company: string | null };
type Payment = { mission_id: string; amount: number; status: string };

const rate = (role: string) => RATES.find((r) => r.role === role);

/** Internal cost and indicative sale value of a time entry, in FCFA; an unknown role counts for nothing. */
export function entryValue(entry: { role: string; minutes: number }) {
  const r = rate(entry.role);
  if (!r) return { cost: 0, sale: 0 };
  return { cost: Math.round((r.cost * entry.minutes) / 60), sale: Math.round((r.sale * entry.minutes) / 60) };
}

export function roleLabel(role: string): string {
  return rate(role)?.label ?? role;
}

/**
 * One line per client with recorded time: hours, internal cost, indicative sale value, provider-confirmed
 * receipts and margin (receipts minus internal cost). Clients without recorded time are left out.
 */
export function clientProfitability(missions: Mission[], entries: Entry[], payments: Payment[]) {
  const byMission = new Map(missions.map((m) => [m.id, m]));
  const lines = new Map<string, { client: string; company: string; minutes: number; cost: number; sale: number; paid: number; margin: number }>();
  for (const e of entries) {
    const mission = byMission.get(e.mission_id);
    if (!mission) continue;
    const line = lines.get(mission.user_id) ?? { client: mission.user_id, company: mission.company ?? "", minutes: 0, cost: 0, sale: 0, paid: 0, margin: 0 };
    const value = entryValue(e);
    line.minutes += e.minutes;
    line.cost += value.cost;
    line.sale += value.sale;
    if (!line.company && mission.company) line.company = mission.company;
    lines.set(mission.user_id, line);
  }
  for (const p of payments) {
    if (p.status !== "payé") continue;
    const mission = byMission.get(p.mission_id);
    const line = mission ? lines.get(mission.user_id) : undefined;
    if (line) line.paid += p.amount;
  }
  return [...lines.values()].map((l) => ({ ...l, margin: l.paid - l.cost })).sort((a, b) => a.margin - b.margin);
}

export function hoursLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`;
}
