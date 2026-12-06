import { describe, it, expect } from "vitest";
import { confirmedSummaryRecord, draftSummaryRecord } from "@/lib/mission-summary";
describe("Résumé d’une demande de mission", () => {
  it("un résumé automatique reste à confirmer, sans validateur", () =>
    expect(draftSummaryRecord("Création d’une SARL à Abidjan.")).toEqual({
      summary: "Création d’une SARL à Abidjan.",
      status: "à confirmer",
      confirmed_by: null,
      confirmed_at: null,
    }));
  it("un résumé non produit est signalé en échec, jamais confirmé", () =>
    expect(draftSummaryRecord(null).status).toBe("échec"));
  it("la confirmation porte le nom de la personne et la date", () =>
    expect(
      confirmedSummaryRecord(" Création d’une SARL à Abidjan. ", "u1", new Date("2026-12-06T10:00:00Z")),
    ).toEqual({
      summary: "Création d’une SARL à Abidjan.",
      status: "confirmé",
      confirmed_by: "u1",
      confirmed_at: "2026-12-06T10:00:00.000Z",
    }));
  it("un résumé vide ne peut pas être confirmé", () =>
    expect(() => confirmedSummaryRecord("  ", "u1", new Date())).toThrow());
});
