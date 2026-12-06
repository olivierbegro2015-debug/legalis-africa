import { describe, it, expect } from "vitest";
import { services, formatPrice } from "@/lib/catalog";
describe("Grille indicative du cahier des charges", () => {
  it("consultation : à partir de 50 000 FCFA", () =>
    expect(services.find((s) => s.slug === "consultation-juridique")?.price).toBe(50000));
  it("analyse de contrat : à partir de 50 000 FCFA", () =>
    expect(services.find((s) => s.slug === "analyse-contractuelle")?.price).toBe(50000));
  it("conformité : à partir de 100 000 FCFA", () =>
    expect(services.find((s) => s.slug === "diagnostic-conformite")?.price).toBe(100000));
  it("externalisation comptable : sur devis", () =>
    expect(services.find((s) => s.slug === "externalisation-comptable")?.price).toBeNull());
  it("due diligence : sur devis", () =>
    expect(services.find((s) => s.slug === "due-diligence")?.price).toBeNull());
  it("un prix non défini ne devient jamais un prix gratuit", () =>
    expect(formatPrice(null)).toBe("Sur devis"));
});
