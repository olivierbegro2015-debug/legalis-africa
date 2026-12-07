import { describe, expect, it } from "vitest";
import { OHADA_COUNTRIES, inCountry, ohadaCountry } from "@/lib/ohada";
import { publicPaths } from "@/lib/public-pages";
import { translate } from "@/lib/i18n";

describe("pages par pays OHADA", () => {
  it("couvre les 17 États membres, chacun avec sa page référencée", () => {
    expect(OHADA_COUNTRIES).toHaveLength(17);
    expect(new Set(OHADA_COUNTRIES.map((c) => c.code)).size).toBe(17);
    for (const c of OHADA_COUNTRIES) expect(publicPaths()).toContain(`/pays/${c.code}`);
  });

  it("garde la page de la Côte d’Ivoire et refuse un pays hors OHADA", () => {
    expect(ohadaCountry("CI")?.name).toBe("Côte d’Ivoire");
    expect(ohadaCountry("sn")?.place).toBe("au Sénégal");
    expect(ohadaCountry("ng")).toBeUndefined();
    expect(ohadaCountry("fr")).toBeUndefined();
  });

  it("écrit le pays dans le titre, dans chaque langue", () => {
    expect(inCountry("Votre cabinet {pays}", "au Sénégal")).toBe("Votre cabinet au Sénégal");
    for (const lang of ["en", "pt", "es", "ar"] as const) {
      for (const c of OHADA_COUNTRIES) {
        expect(translate(lang, c.place), `${lang} ${c.code}`).not.toBe(c.place);
      }
      expect(translate(lang, "Votre cabinet {pays}")).toContain("{pays}");
    }
  });
});
