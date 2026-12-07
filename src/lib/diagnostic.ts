import { services } from "@/lib/catalog";

type Slug = (typeof services)[number]["slug"];

/** The situations a visitor can tick in the online diagnostic, each pointing to one service of the catalogue. */
export const diagnosticQuestions: readonly { id: string; domain: string; text: string; service: Slug }[] = [
  { id: "decision", domain: "Juridique", text: "Je prépare une décision ou un engagement important pour l’entreprise.", service: "consultation-juridique" },
  { id: "contrat", domain: "Juridique", text: "Je dois signer ou renégocier un contrat.", service: "analyse-contractuelle" },
  { id: "fiscal", domain: "Fiscalité", text: "Je ne suis pas certain d’être à jour de mes obligations fiscales.", service: "diagnostic-fiscal" },
  { id: "compta", domain: "Comptabilité", text: "Ma comptabilité n’est pas tenue régulièrement.", service: "externalisation-comptable" },
  { id: "rh", domain: "Social & RH", text: "J’emploie ou je vais recruter des salariés.", service: "conseil-social-rh" },
  { id: "gouvernance", domain: "Corporate", text: "Mes assemblées et mes registres ne sont pas à jour.", service: "gouvernance-ohada" },
  { id: "operation", domain: "Corporate", text: "Je prépare une levée de fonds, une cession ou une acquisition.", service: "due-diligence" },
  { id: "conformite", domain: "Conformité", text: "Je souhaite un bilan global de mes obligations.", service: "diagnostic-conformite" },
];

/** Services recommended for the ticked situations, with a first estimate: the sum of the "from" prices; the rest is on quote. */
export function recommend(answerIds: readonly string[]) {
  const slugs = new Set(
    diagnosticQuestions.filter((q) => answerIds.includes(q.id)).map((q) => q.service),
  );
  const recommended = services.filter((s) => slugs.has(s.slug));
  return {
    recommended,
    from: recommended.reduce((sum, s) => sum + (s.price ?? 0), 0),
    onQuote: recommended.filter((s) => s.price === null).length,
    // Several domains at once are better served by a coordinated monthly offer.
    suggestOffer: new Set(recommended.map((s) => s.category)).size >= 3,
  };
}
