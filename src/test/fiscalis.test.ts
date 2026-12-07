import { describe, expect, it } from "vitest";
import { DEFAULT_DUE_DAY, fiscalActions, fiscalDeadlines, isFiscalDueDate } from "@/lib/fiscalis";

const monthly = { periodicity: "Mensuelle", due_day: 10, due_month: 1, created_at: "2026-10-01T08:00:00Z" };
const today = new Date("2026-12-07T09:00:00Z");

describe("échéances FISCALIS 360", () => {
  it("retient par défaut le 10 du mois, pour alerter tôt", () => {
    expect(DEFAULT_DUE_DAY).toBe(10);
  });

  it("liste les échéances manquées depuis l’enregistrement puis la prochaine", () => {
    expect(fiscalDeadlines(monthly, [], today)).toEqual([
      { date: "2026-10-10", status: "Dépassée" },
      { date: "2026-11-10", status: "Dépassée" },
      { date: "2026-12-10", status: "À préparer" },
    ]);
  });

  it("retire les échéances déclarées et passe à la suivante", () => {
    expect(fiscalDeadlines(monthly, ["2026-10-10", "2026-11-10", "2026-12-10"], today)).toEqual([
      { date: "2027-01-10", status: "À venir" },
    ]);
  });

  it("ne compte aucune échéance antérieure à l’enregistrement de l’obligation", () => {
    const recorded = { ...monthly, created_at: "2026-11-20T08:00:00Z" };
    expect(fiscalDeadlines(recorded, [], today)).toEqual([{ date: "2026-12-10", status: "À préparer" }]);
  });

  it("suit un rythme trimestriel ou annuel à partir du mois indiqué", () => {
    const quarterly = { periodicity: "Trimestrielle", due_day: 15, due_month: 1, created_at: "2026-11-01T00:00:00Z" };
    expect(fiscalDeadlines(quarterly, [], today)).toEqual([{ date: "2027-01-15", status: "À venir" }]);
    const yearly = { periodicity: "Annuelle", due_day: 28, due_month: 6, created_at: "2026-11-01T00:00:00Z" };
    expect(fiscalDeadlines(yearly, [], today)).toEqual([{ date: "2027-06-28", status: "À venir" }]);
  });

  it("n’accepte une déclaration que pour une vraie échéance de l’obligation", () => {
    expect(isFiscalDueDate(monthly, "2026-11-10")).toBe(true);
    expect(isFiscalDueDate(monthly, "2026-11-11")).toBe(false);
    expect(isFiscalDueDate(monthly, "2026-09-10")).toBe(false);
    expect(isFiscalDueDate(monthly, "2026-13-10")).toBe(false);
  });

  it("n’alerte que pour les échéances dépassées ou proches", () => {
    const calm = { ...monthly, id: "b", kind: "Patente", periodicity: "Annuelle", due_month: 6, fiscal_filings: [] };
    const late = { ...monthly, id: "a", kind: "TVA", fiscal_filings: [{ due_date: "2026-10-10" }] };
    expect(fiscalActions([late, calm], today).map((a) => [a.kind, a.detail])).toEqual([
      ["Échéance fiscale dépassée", "TVA"],
      ["Échéance fiscale à préparer", "TVA"],
    ]);
  });
});
