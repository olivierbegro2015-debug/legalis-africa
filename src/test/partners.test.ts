import { describe, expect, it } from "vitest";
import { canRefer, partnerAccess, referralCounts } from "@/lib/partners";

describe("espace partenaires", () => {
  it("sans demande, ou demande à étudier ou refusée : pas de recommandation", () => {
    expect(canRefer(null)).toBe(false);
    expect(canRefer({ status: "à étudier" })).toBe(false);
    expect(canRefer({ status: "refusée" })).toBe(false);
  });
  it("seul un partenaire accepté par le cabinet peut recommander un client", () =>
    expect(canRefer({ status: "acceptée" })).toBe(true));
  it("un état inconnu reste à étudier", () => expect(partnerAccess({ status: "validée" })).toBe("à étudier"));
  it("les chiffres du partenaire viennent de ses recommandations réelles", () => {
    expect(referralCounts([])).toEqual({ total: 0, open: 0, converted: 0 });
    expect(
      referralCounts([{ status: "reçue" }, { status: "contactée" }, { status: "devenue cliente" }, { status: "sans suite" }]),
    ).toEqual({ total: 4, open: 2, converted: 1 });
  });
});
