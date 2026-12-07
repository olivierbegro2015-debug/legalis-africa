import { describe, expect, it } from "vitest";
import { RATES, clientProfitability, entryValue } from "@/lib/profitability";
import { SYSCOHADA_CHECKLIST } from "@/lib/syscohada";

describe("rentabilité par client", () => {
  it("applique la grille horaire du cabinet", () => {
    expect(RATES).toHaveLength(9);
    expect(entryValue({ role: "juriste-senior", minutes: 60 })).toEqual({ cost: 15_000, sale: 50_000 });
    expect(entryValue({ role: "assistant-administratif", minutes: 90 })).toEqual({ cost: 4_500, sale: 15_000 });
    expect(entryValue({ role: "gerant", minutes: 30 })).toEqual({ cost: 12_500, sale: 50_000 });
    expect(entryValue({ role: "traitement-automatise", minutes: 60 })).toEqual({ cost: 1_000, sale: 5_000 });
    expect(entryValue({ role: "inconnu", minutes: 60 })).toEqual({ cost: 0, sale: 0 });
  });

  it("marge = paiements confirmés moins coût interne, par client", () => {
    const missions = [
      { id: "m1", user_id: "a", company: "Alpha" },
      { id: "m2", user_id: "a", company: "Alpha" },
      { id: "m3", user_id: "b", company: "Bêta" },
    ];
    const lines = clientProfitability(
      missions,
      [
        { mission_id: "m1", role: "comptable-confirme", minutes: 120 },
        { mission_id: "m2", role: "fiscaliste-senior", minutes: 60 },
        { mission_id: "m3", role: "consultant-expert", minutes: 60 },
      ],
      [
        { mission_id: "m1", amount: 100_000, status: "payé" },
        { mission_id: "m2", amount: 50_000, status: "demandé" },
      ],
    );
    expect(lines).toEqual([
      { client: "b", company: "Bêta", minutes: 60, cost: 20_000, sale: 75_000, paid: 0, margin: -20_000 },
      { client: "a", company: "Alpha", minutes: 180, cost: 31_000, sale: 100_000, paid: 100_000, margin: 69_000 },
    ]);
  });

  it("la liste SYSCOHADA compte 16 contrôles du mois et 5 de clôture", () => {
    const count = (i: number) => (SYSCOHADA_CHECKLIST[i]?.groups ?? []).reduce((n, g) => n + g.items.length, 0);
    expect([count(0), count(1)]).toEqual([16, 5]);
  });
});
