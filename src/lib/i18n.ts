// Client-safe language rules and lookups. French is the reference language: every other
// language is looked up by the French sentence, so a missing translation shows the French text.
import en from "./i18n/en.json";
import pt from "./i18n/pt.json";
import es from "./i18n/es.json";
import ar from "./i18n/ar.json";

export type Lang = "fr" | "en" | "pt" | "es" | "ar";
export const LANGS: readonly [Lang, string][] = [
  ["fr", "Français"],
  ["en", "English"],
  ["pt", "Português"],
  ["es", "Español"],
  ["ar", "العربية"],
];
export const LANG_COOKIE = "legalis-lang";
export const isLang = (v: unknown): v is Lang =>
  typeof v === "string" && LANGS.some(([code]) => code === v);
export const langDir = (lang: Lang) => (lang === "ar" ? "rtl" : "ltr");

/** Official language of each African country among the five the site speaks; French otherwise. */
const OFFICIAL: Record<Exclude<Lang, "fr">, readonly string[]> = {
  en: [
    "NG", "GH", "KE", "UG", "TZ", "ZA", "ZM", "ZW", "MW", "BW", "NA", "LS", "SZ", "LR", "SL",
    "GM", "SS", "ET", "ER", "RW", "MU", "SC",
  ],
  pt: ["AO", "MZ", "GW", "CV", "ST"],
  es: ["GQ"],
  ar: ["MA", "DZ", "TN", "LY", "EG", "SD", "MR", "SO", "DJ", "KM"],
};
const AFRICA_FR = [
  "CI", "SN", "BJ", "TG", "BF", "ML", "NE", "CM", "GA", "CG", "CD", "CF", "TD", "GN", "BI", "MG",
];

/** Language of a country when the site knows it, otherwise undefined (outside Africa). */
export function officialLang(country: string | null | undefined): Lang | undefined {
  const code = (country ?? "").toUpperCase();
  for (const lang of ["en", "pt", "es", "ar"] as const) {
    if (OFFICIAL[lang].includes(code)) return lang;
  }
  return AFRICA_FR.includes(code) ? "fr" : undefined;
}

/**
 * Language a visitor sees: their own choice first, then the official language of the country
 * they visit from, then their browser's language, then French.
 */
export function pickLang(input: {
  chosen?: string | null | undefined;
  country?: string | null | undefined;
  acceptLanguage?: string | null | undefined;
}): Lang {
  if (isLang(input.chosen)) return input.chosen;
  const official = officialLang(input.country);
  if (official) return official;
  for (const part of (input.acceptLanguage ?? "").split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isLang(code)) return code;
  }
  return "fr";
}

const DICTS: Record<Exclude<Lang, "fr">, Record<string, string>> = { en, pt, es, ar };
const LOCALES: Record<Lang, string> = {
  fr: "fr-FR",
  en: "en-GB",
  pt: "pt-PT",
  es: "es-ES",
  ar: "ar",
};
export const localeOf = (lang: Lang) => LOCALES[lang];

/** Translates a French sentence; anything that is not a known sentence is returned unchanged. */
export function translate<T>(lang: Lang | undefined, value: T): T {
  if (typeof value !== "string" || !lang || lang === "fr") return value;
  return (DICTS[lang][value] ?? value) as T;
}
