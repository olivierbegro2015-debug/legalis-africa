import { localeOf, translate, type Lang } from "./i18n";
export const services = [
  {
    slug: "consultation-juridique",
    category: "Juridique",
    desk: "LEGAL DESK",
    title: "Consultation juridique",
    description:
      "Éclairez vos décisions avec un conseil adapté à votre entreprise et au droit OHADA.",
    price: 50000,
    icon: "scale",
    deliverables: [
      "Entretien avec un professionnel",
      "Analyse de votre situation",
      "Note de synthèse et recommandations",
    ],
    documents: ["Présentation de votre besoin", "Documents utiles à la consultation"],
  },
  {
    slug: "analyse-contractuelle",
    category: "Juridique",
    desk: "LEGAL DESK",
    title: "Analyse de vos contrats",
    description: "Identifiez les clauses sensibles et sécurisez vos engagements commerciaux.",
    price: 50000,
    icon: "file",
    deliverables: [
      "Revue documentaire",
      "Identification des risques",
      "Propositions soumises à validation professionnelle",
    ],
    documents: ["Contrat à analyser", "Contexte et objectifs de la négociation"],
  },
  {
    slug: "diagnostic-fiscal",
    category: "Fiscalité",
    desk: "TAX DESK",
    title: "Diagnostic fiscal",
    description: "Faites le point sur vos obligations et préparez vos prochaines échéances.",
    price: null,
    icon: "chart",
    deliverables: ["État des obligations", "Revue des pièces transmises", "Plan d’action fiscal"],
    documents: ["Informations sur votre régime fiscal", "Déclarations et pièces comptables utiles"],
  },
  {
    slug: "externalisation-comptable",
    category: "Comptabilité",
    desk: "ACCOUNTING DESK",
    title: "Externalisation comptable",
    description:
      "Confiez la préparation et le suivi de votre comptabilité à un interlocuteur dédié.",
    price: null,
    icon: "calculator",
    deliverables: [
      "Collecte et revue des justificatifs",
      "Préparation comptable SYSCOHADA",
      "Tableaux de suivi selon lettre de mission",
    ],
    documents: ["Informations sur votre activité", "Volumes et derniers états comptables"],
  },
  {
    slug: "diagnostic-conformite",
    category: "Conformité",
    desk: "COMPLIANCE DESK",
    title: "Diagnostic de conformité",
    description: "Identifiez vos priorités juridiques, fiscales et organisationnelles.",
    price: 100000,
    icon: "shield",
    deliverables: [
      "Cartographie initiale des risques",
      "Priorités de mise en conformité",
      "Plan d’action documenté",
    ],
    documents: ["Documents constitutifs", "Liste des obligations et contrats principaux"],
  },
  {
    slug: "conseil-social-rh",
    category: "Social & RH",
    desk: "PEOPLE DESK",
    title: "Conseil social & RH",
    description: "Structurez vos relations de travail et le suivi de vos obligations sociales.",
    price: null,
    icon: "users",
    deliverables: [
      "Analyse du besoin RH",
      "Revue des documents concernés",
      "Recommandations validées",
    ],
    documents: ["Contexte de la demande", "Contrats et documents pertinents"],
  },
  {
    slug: "gouvernance-ohada",
    category: "Corporate",
    desk: "LEGAL DESK",
    title: "Gouvernance & secrétariat juridique",
    description: "Accompagnez les décisions de votre société et la tenue de ses registres.",
    price: null,
    icon: "building",
    deliverables: [
      "Revue de la gouvernance",
      "Préparation des actes convenus",
      "Calendrier de suivi",
    ],
    documents: ["Statuts à jour", "Registres et derniers procès-verbaux"],
  },
  {
    slug: "due-diligence",
    category: "Corporate",
    desk: "LEGAL DESK",
    title: "Due diligence & opérations corporate",
    description: "Préparez vos investissements, restructurations et opérations de croissance.",
    price: null,
    icon: "briefcase",
    deliverables: [
      "Périmètre d’audit défini par contrat",
      "Rapport de revue",
      "Synthèse des risques et recommandations",
    ],
    documents: ["Présentation de l’opération", "Documents de la société concernée"],
  },
] as const;
export const categories = [
  "Toutes les expertises",
  "Juridique",
  "Fiscalité",
  "Comptabilité",
  "Social & RH",
  "Conformité",
  "Corporate",
];
export const formatPrice = (price: number | null, lang: Lang = "fr") =>
  price === null
    ? translate(lang, "Sur devis")
    : translate(lang, "À partir de {n} FCFA").replace(
        "{n}",
        new Intl.NumberFormat(localeOf(lang)).format(price),
      );
export function pageHead(title: string, description: string, lang: Lang = "fr") {
  const fullTitle = `${translate(lang, title)} | LEGALIS AFRICA`;
  const text = translate(lang, description);
  return {
    meta: [
      { title: fullTitle },
      { name: "description", content: text },
      { property: "og:title", content: fullTitle },
      { property: "og:description", content: text },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
