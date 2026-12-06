import { describe, it, expect } from "vitest";
import { services, formatPrice } from "@/lib/catalog";
describe("Grille indicative du cahier des charges", () => {
  it("consultation ciblée : 25 000 FCFA", () =>
    expect(services.find((s) => s.slug === "consultation-juridique")?.price).toBe(25000));
  it("analyse documentaire : 35 000 FCFA", () =>
    expect(services.find((s) => s.slug === "analyse-contractuelle")?.price).toBe(35000));
  it("diagnostic conformité : 50 000 FCFA", () =>
    expect(services.find((s) => s.slug === "diagnostic-conformite")?.price).toBe(50000));
  it("externalisation comptable : sur devis", () =>
    expect(services.find((s) => s.slug === "externalisation-comptable")?.price).toBeNull());
  it("due diligence : sur devis", () =>
    expect(services.find((s) => s.slug === "due-diligence")?.price).toBeNull());
  it("un prix non défini ne devient jamais un prix gratuit", () =>
    expect(formatPrice(null)).toBe("Sur devis"));
});
