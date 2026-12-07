/** Technology platforms around the firm. Each is a separate product: listing one here never means data is exchanged with it. */
export const ecosystem = [
  { name: "SANKOFA ONE", text: "Création, gestion et développement de l’entreprise.", to: "/sankofa-one" },
  { name: "E-DFE", text: "Identité fiscale numérique.", to: null },
  // FISCALIS 360 is a module of this site: the client's tax calendar and documents in their own space.
  { name: "FISCALIS 360", text: "Conformité fiscale : échéances, pièces et suivi par le cabinet dans votre espace client.", to: "/fiscalis-360" },
  { name: "DJELI IA", text: "Assistance intelligente.", to: null },
] as const;
