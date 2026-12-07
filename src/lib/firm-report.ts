import { services } from "@/lib/catalog";
import { waitingDays } from "@/lib/triage-delays";

/** Firm steering figures for the triage page: unpaid requests and the month's activity. Pure, from real rows only. */
type Payment = { id: string; mission_id: string; amount: number; label: string; status: string; created_at: string; paid_at: string | null };
type Mission = { status: string; created_at: string };

export const UNPAID_STATUS = "demandé";
export const PAID_STATUS = "payé";

/** Payment requests still awaiting payment, oldest first, with their total. No lateness threshold: the firm has not set one. */
export function unpaidOverview(payments: Payment[], now: Date) {
  const items = payments
    .filter((p) => p.status === UNPAID_STATUS)
    .map((p) => ({ id: p.id, missionId: p.mission_id, label: p.label, amount: p.amount, days: waitingDays(p.created_at, now) }))
    .sort((a, b) => b.days - a.days);
  return {
    count: items.length,
    total: items.reduce((sum, p) => sum + p.amount, 0),
    oldestDays: items[0]?.days ?? null,
    items,
  };
}

const sameMonth = (iso: string | null, now: Date) => {
  if (!iso) return false;
  const date = new Date(iso);
  return date.getUTCFullYear() === now.getUTCFullYear() && date.getUTCMonth() === now.getUTCMonth();
};

/** Activity of the current calendar month (UTC): requests received, payments asked and payments confirmed by a provider. */
export function monthlyActivity(missions: Mission[], payments: Payment[], now: Date) {
  const received = missions.filter((m) => sameMonth(m.created_at, now));
  const byStatus: Record<string, number> = {};
  for (const m of received) byStatus[m.status] = (byStatus[m.status] ?? 0) + 1;
  const asked = payments.filter((p) => sameMonth(p.created_at, now) && (p.status === UNPAID_STATUS || p.status === PAID_STATUS));
  const paid = payments.filter((p) => p.status === PAID_STATUS && sameMonth(p.paid_at, now));
  const sum = (rows: Payment[]) => rows.reduce((total, p) => total + p.amount, 0);
  return {
    month: new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(now),
    received: received.length,
    byStatus,
    askedCount: asked.length,
    askedTotal: sum(asked),
    paidCount: paid.length,
    paidTotal: sum(paid),
  };
}

const MONTHLY_CONTROL_SLUG = "controle-mensuel";
const WAITING = "à qualifier";

/** The firm's field of a request, read from the catalogue; a request outside it is counted under "Autre", never guessed. */
export function missionDomain(slug: string | null): string {
  if (slug === MONTHLY_CONTROL_SLUG) return "Contrôle mensuel";
  return services.find((s) => s.slug === slug)?.category ?? "Autre";
}

/** One line per field of practice: requests received this month and requests still waiting to be qualified. Fields with nothing are left out. */
export function domainReport(missions: (Mission & { service_slug: string | null })[], now: Date) {
  const lines = new Map<string, { domain: string; received: number; waiting: number }>();
  for (const m of missions) {
    const thisMonth = sameMonth(m.created_at, now);
    const waiting = m.status === WAITING;
    if (!thisMonth && !waiting) continue;
    const domain = missionDomain(m.service_slug);
    const line = lines.get(domain) ?? { domain, received: 0, waiting: 0 };
    if (thisMonth) line.received += 1;
    if (waiting) line.waiting += 1;
    lines.set(domain, line);
  }
  return [...lines.values()].sort((a, b) => b.received - a.received || a.domain.localeCompare(b.domain, "fr"));
}
