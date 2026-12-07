import { describe, expect, it } from "vitest";
import { integratedReport } from "@/lib/client-report";

const today = new Date("2026-12-07T12:00:00Z");

describe("rapport intégré par client", () => {
  it("range chaque élément dans son domaine, par client", () => {
    const lines = integratedReport(
      {
        missions: [
          { user_id: "a", company: "Alpha", service_slug: "controle-mensuel", status: "en cours" },
          { user_id: "b", company: "Bêta", service_slug: "inconnu", status: "à qualifier" },
        ],
        contracts: [{ id: "c1", user_id: "a", company: "Alpha", title: "Bail", end_date: "2027-01-15", notice_days: 30, auto_renewal: false }],
        obligations: [
          { id: "o1", user_id: "a", company: "Alpha", kind: "TVA", periodicity: "Mensuelle", due_day: 10, due_month: 1, created_at: "2026-11-01T00:00:00Z", fiscal_filings: [{ due_date: "2026-11-10", reviewed_at: null }] },
        ],
        controls: [{ user_id: "a", company: "Alpha", status: "ouvert", monthly_control_items: [{ status: "attendu" }, { status: "manquant" }, { status: "anomalie" }, { status: "reçu" }] }],
        payments: [{ user_id: "a", amount: 50_000, status: "demandé" }, { user_id: "a", amount: 70_000, status: "payé" }],
      },
      today,
    );
    expect(lines).toEqual([
      { client: "a", company: "Alpha", legalRequests: 0, contractAlerts: 1, fiscalAlerts: 1, filingsToVerify: 1, accountingRequests: 0, piecesAwaited: 2, anomalies: 1, hrRequests: 0, unpaid: 50_000 },
      { client: "b", company: "Bêta", legalRequests: 0, contractAlerts: 0, fiscalAlerts: 0, filingsToVerify: 0, accountingRequests: 0, piecesAwaited: 0, anomalies: 0, hrRequests: 0, unpaid: 0 },
    ]);
  });
});
