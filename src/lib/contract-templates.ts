import type { CONTRACT_KINDS } from "@/lib/contracts";

/**
 * Reusable outlines the client can start a contract from: the clauses to plan for, never a contract text.
 * The firm drafts and validates the actual wording, so nothing here states a legal rule or a deadline.
 */
export const CONTRACT_TEMPLATES: {
  kind: (typeof CONTRACT_KINDS)[number];
  title: string;
  clauses: string[];
}[] = [
  {
    kind: "Bail commercial",
    title: "Bail commercial",
    clauses: [
      "Désignation des locaux et destination autorisée",
      "Durée, renouvellement et conditions de congé",
      "Loyer, révision, charges et dépôt de garantie",
      "Travaux, entretien et réparations",
      "Cession, sous-location et résiliation",
    ],
  },
  {
    kind: "Contrat de travail",
    title: "Contrat de travail",
    clauses: [
      "Fonction, classification et lieu de travail",
      "Durée du contrat et période d’essai",
      "Rémunération, primes et avantages",
      "Temps de travail et congés",
      "Confidentialité, non-concurrence et rupture",
    ],
  },
  {
    kind: "Fourniture ou prestation",
    title: "Contrat de prestation de services",
    clauses: [
      "Objet, périmètre et livrables",
      "Prix, facturation et délais de paiement",
      "Délais d’exécution et pénalités",
      "Responsabilité, garanties et assurance",
      "Durée, résiliation et règlement des litiges",
    ],
  },
  {
    kind: "Confidentialité",
    title: "Accord de confidentialité",
    clauses: [
      "Définition des informations confidentielles",
      "Obligations de la partie qui reçoit les informations",
      "Exceptions à la confidentialité",
      "Durée de l’engagement",
      "Restitution, sanctions et droit applicable",
    ],
  },
];
