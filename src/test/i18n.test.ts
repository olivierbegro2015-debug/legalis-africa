import { describe, expect, it } from "vitest";
import { officialLang, pickLang, translate } from "@/lib/i18n";
import en from "@/lib/i18n/en.json";
import pt from "@/lib/i18n/pt.json";
import es from "@/lib/i18n/es.json";
import ar from "@/lib/i18n/ar.json";

describe("langue du site", () => {
  it("suit la langue officielle du pays du visiteur", () => {
    expect(officialLang("CI")).toBe("fr");
    expect(officialLang("NG")).toBe("en");
    expect(officialLang("gh")).toBe("en");
    expect(officialLang("AO")).toBe("pt");
    expect(officialLang("GW")).toBe("pt");
    expect(officialLang("GQ")).toBe("es");
    expect(officialLang("MA")).toBe("ar");
    expect(officialLang("EG")).toBe("ar");
  });

  it("donne la priorité au choix du visiteur, puis au pays, puis au navigateur, puis au français", () => {
    expect(pickLang({ chosen: "pt", country: "NG", acceptLanguage: "ar" })).toBe("pt");
    expect(pickLang({ country: "NG", acceptLanguage: "fr-FR,fr;q=0.9" })).toBe("en");
    expect(pickLang({ country: "US", acceptLanguage: "es-ES,es;q=0.9,en;q=0.8" })).toBe("es");
    expect(pickLang({ chosen: "xx", country: null, acceptLanguage: "de-DE" })).toBe("fr");
    expect(pickLang({})).toBe("fr");
  });

  it("chaque phrase existe dans les quatre autres langues, montants conservés", () => {
    const keys = Object.keys(en).sort();
    for (const dict of [pt, es, ar] as Record<string, string>[]) {
      expect(Object.keys(dict).sort()).toEqual(keys);
    }
    for (const dict of [en, pt, es, ar] as Record<string, string>[]) {
      for (const key of keys) {
        expect(dict[key]?.trim()).toBeTruthy();
        expect(dict[key]?.includes("{n}")).toBe(key.includes("{n}"));
      }
    }
  });

  it("garde le français quand une phrase est inconnue", () => {
    expect(translate("en", "Phrase jamais traduite")).toBe("Phrase jamais traduite");
    expect(translate("en", "Sur devis")).not.toBe("Sur devis");
    expect(translate("fr", "Sur devis")).toBe("Sur devis");
  });
});
