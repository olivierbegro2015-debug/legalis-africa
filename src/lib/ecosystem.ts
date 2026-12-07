/** Public address of E-DFE, the owner's separate product; change it here only. */
export const EDFE_URL = "https://dfe.legalisafrica1.com";

/** Technology platforms around the firm. Each is a separate product: listing one here never means data is exchanged with it. `href` is the product's own public site, opened in a new tab. */
export const ecosystem = [
  { name: "SANKOFA ONE", text: "Création, gestion et développement de l’entreprise.", to: "/sankofa-one", href: "https://www.sankofaone.com" },
  { name: "E-DFE", text: "Identité fiscale numérique.", to: null, href: EDFE_URL },
  // FISCALIS 360 is a module of this site: the client's tax calendar and documents in their own space.
  { name: "FISCALIS 360", text: "Conformité fiscale : échéances, pièces et suivi par le cabinet dans votre espace client.", to: "/fiscalis-360", href: null },
  // DJELI IA is the name of this site's orientation assistant (signed-in clients only).
  { name: "DJELI IA", text: "Assistance intelligente.", to: "/assistant", href: null },
] as const;
