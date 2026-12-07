import { describe, expect, it } from "vitest";
import { domainReport, monthlyActivity, unpaidOverview } from "@/lib/firm-report";

const now = new Date("2026-12-07T12:00:00Z");
const pay = (id: string, amount: number, status: string, created_at: string, paid_at: string | null = null) => ({
  id, mission_id: `m-${id}`, amount, label: `Honoraires ${id}`, status, created_at, paid_at,
});
const payments = [
  pay("a", 50_000, "demandé", "2026-12-05T10:00:00Z"),
  pay("b", 150_000, "demandé", "2026-11-20T10:00:00Z"),
  pay("c", 100_000, "payé", "2026-11-28T10:00:00Z", "2026-12-02T09:00:00Z"),
  pay("d", 250_000, "annulé", "2026-12-01T10:00:00Z"),
];

describe("pilotage du cabinet", () => {
  it("ne compte en impayé que les demandes encore dues, la plus ancienne d’abord", () => {
    const unpaid = unpaidOverview(payments, now);
    expect(unpaid.count).toBe(2);
    expect(unpaid.total).toBe(200_000);
    expect(unpaid.oldestDays).toBe(17);
    expect(unpaid.items.map((p) => p.id)).toEqual(["b", "a"]);
    expect(unpaidOverview([], now)).toMatchObject({ count: 0, total: 0, oldestDays: null });
  });

  it("résume le mois en cours à partir des lignes réelles", () => {
    const missions = [
      { status: "à qualifier", created_at: "2026-12-06T08:00:00Z" },
      { status: "annulée", created_at: "2026-12-02T08:00:00Z" },
      { status: "à qualifier", created_at: "2026-11-30T08:00:00Z" },
    ];
    const report = monthlyActivity(missions, payments, now);
    expect(report.month).toBe("décembre 2026");
    expect(report.received).toBe(2);
    expect(report.byStatus).toEqual({ "à qualifier": 1, annulée: 1 });
    // Asked this month: only "a" (the cancelled one is left out); paid this month: "c".
    expect(report).toMatchObject({ askedCount: 1, askedTotal: 50_000, paidCount: 1, paidTotal: 100_000 });
  });

  it("répartit les demandes par domaine du catalogue, sans deviner un domaine inconnu", () => {
    const m = (service_slug: string | null, status: string, created_at: string) => ({ service_slug, status, created_at });
    const lines = domainReport(
      [
        m("consultation-juridique", "à qualifier", "2026-12-06T08:00:00Z"),
        m("analyse-contractuelle", "en cours", "2026-12-03T08:00:00Z"),
        m("diagnostic-fiscal", "à qualifier", "2026-11-10T08:00:00Z"),
        m("controle-mensuel", "en cours", "2026-12-01T08:00:00Z"),
        m("ancien-service", "en cours", "2026-12-01T08:00:00Z"),
        m("conseil-social-rh", "en cours", "2026-10-01T08:00:00Z"),
      ],
      now,
    );
    expect(lines).toEqual([
      { domain: "Juridique", received: 2, waiting: 1 },
      { domain: "Autre", received: 1, waiting: 0 },
      { domain: "Contrôle mensuel", received: 1, waiting: 0 },
      { domain: "Fiscalité", received: 0, waiting: 1 },
    ]);
  });
});
