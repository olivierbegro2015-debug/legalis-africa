import { describe, it, expect } from "vitest";
import { voteSummary } from "@/lib/governance";

describe("décompte prudent des résolutions", () => {
  it("les voix non renseignées ne sont pas converties en zéro", () => {
    expect(voteSummary({ votes_for: null, votes_against: null, abstentions: null })).toBeNull();
    expect(voteSummary({ votes_for: 600, votes_against: 200, abstentions: null })).toBeNull();
  });
  it("compte les trois catégories sans décision d’adoption", () => {
    expect(voteSummary({ votes_for: 600, votes_against: 200, abstentions: 200 })).toEqual({ total: 1000, percentFor: 60 });
  });
  it("zéro voix ne produit aucun pourcentage", () => {
    expect(voteSummary({ votes_for: 0, votes_against: 0, abstentions: 0 })).toEqual({ total: 0, percentFor: null });
  });
});