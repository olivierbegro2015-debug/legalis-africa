/** The 17 OHADA member states: one public page each. `place` is the French "in <country>" phrase, the key translated in every language file. */
export const OHADA_COUNTRIES = [
  { code: "bj", name: "Bénin", place: "au Bénin" },
  { code: "bf", name: "Burkina Faso", place: "au Burkina Faso" },
  { code: "cm", name: "Cameroun", place: "au Cameroun" },
  { code: "cf", name: "Centrafrique", place: "en Centrafrique" },
  { code: "km", name: "Comores", place: "aux Comores" },
  { code: "cg", name: "Congo", place: "au Congo" },
  { code: "ci", name: "Côte d’Ivoire", place: "en Côte d’Ivoire" },
  { code: "ga", name: "Gabon", place: "au Gabon" },
  { code: "gn", name: "Guinée", place: "en Guinée" },
  { code: "gw", name: "Guinée-Bissau", place: "en Guinée-Bissau" },
  { code: "gq", name: "Guinée équatoriale", place: "en Guinée équatoriale" },
  { code: "ml", name: "Mali", place: "au Mali" },
  { code: "ne", name: "Niger", place: "au Niger" },
  { code: "cd", name: "République démocratique du Congo", place: "en République démocratique du Congo" },
  { code: "sn", name: "Sénégal", place: "au Sénégal" },
  { code: "td", name: "Tchad", place: "au Tchad" },
  { code: "tg", name: "Togo", place: "au Togo" },
] as const;

export type OhadaCountry = (typeof OHADA_COUNTRIES)[number];

export const ohadaCountry = (code: string): OhadaCountry | undefined =>
  OHADA_COUNTRIES.find((c) => c.code === code.toLowerCase());

/** Puts the translated "in <country>" phrase into a translated sentence. */
export const inCountry = (sentence: string, place: string) => sentence.replace("{pays}", place);

export const COUNTRY_TITLE = "Votre cabinet {pays}";
export const COUNTRY_DESCRIPTION =
  "Accompagnement juridique, fiscal et comptable pour votre entreprise {pays}, dans le cadre OHADA.";
