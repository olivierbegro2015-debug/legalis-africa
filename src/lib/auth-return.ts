import { COMPANY } from "@/lib/legal";

/** Pages a visitor may be sent back to after signing in (private pages, and the request form so a draft is not lost); anything else falls back to the client space. */
export const RETURN_PATHS = [
  "/espace-client",
  "/espace-partenaire",
  "/partenaires-cabinet",
  "/tri",
  "/profil",
  "/contrats",
  "/fiscalis-360",
  "/gouvernance",
  "/dossier-juridique",
  "/suivi-mensuel",
  "/fiches-clients",
  "/prospects",
  "/documents-rh",
  "/salaries",
  "/contact",
] as const;
export type ReturnPath = (typeof RETURN_PATHS)[number];

/** Only a listed private page is accepted, so a link can never send a visitor to another site. */
export function returnPath(value: unknown): ReturnPath | null {
  return RETURN_PATHS.find((p) => p === value) ?? null;
}

/** Search values for the sign-in page: the private page to open afterwards, when it is a listed one. */
export function returnSearch(pathname: unknown): { retour?: ReturnPath } {
  const retour = returnPath(pathname);
  return retour ? { retour } : {};
}

/** Address put in an e-mail: the sign-in page of the published site, which then opens the private page. */
export function emailLink(path: ReturnPath) {
  return `${COMPANY.site}/auth?retour=${encodeURIComponent(path)}`;
}
