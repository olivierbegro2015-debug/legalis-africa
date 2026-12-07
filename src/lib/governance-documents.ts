import { DECISION_KINDS, type Resolution } from "@/lib/governance";

/**
 * Outlines and prefilled drafts for meeting notices and minutes. They list what to plan for and place the
 * client's own entries; they never state a legal rule. The firm drafts and validates the real documents.
 * Drafts are written in French only, the firm's working language for company documents.
 */
type Kind = (typeof DECISION_KINDS)[number];

const MEETING = [
  "Date, heure, lieu et auteur de la convocation",
  "Associés présents ou représentés et quorum",
  "Présidence de séance et secrétaire",
  "Rappel de l’ordre du jour",
  "Documents présentés et débats",
  "Résolutions et résultat des votes",
  "Clôture de la séance et signatures",
];

export const MINUTES_TEMPLATES: { kind: Kind; sections: string[] }[] = [
  { kind: "Assemblée générale ordinaire", sections: MEETING },
  {
    kind: "Assemblée générale extraordinaire",
    sections: [...MEETING.slice(0, 4), "Modification proposée et rapports présentés", ...MEETING.slice(5)],
  },
  {
    kind: "Décision de l’associé unique",
    sections: [
      "Identité et qualité de l’associé unique",
      "Objet de la décision",
      "Documents examinés",
      "Décisions prises",
      "Date, lieu et signature",
    ],
  },
  {
    kind: "Décision de la gérance",
    sections: [
      "Identité et qualité du ou des gérants",
      "Objet et motifs de la décision",
      "Décision prise",
      "Date, lieu et signature",
    ],
  },
  {
    kind: "Conseil d’administration",
    sections: [
      "Date, heure, lieu et mode de convocation",
      "Administrateurs présents, représentés ou absents et quorum",
      "Présidence de séance et secrétaire",
      "Rappel de l’ordre du jour",
      "Délibérations et résultat des votes",
      "Clôture de la séance et signatures",
    ],
  },
  {
    kind: "Autre décision",
    sections: ["Auteur de la décision et qualité", "Objet de la décision", "Décision prise", "Date, lieu et signature"],
  },
];

export type DraftSource = {
  company: string;
  kind: string;
  title: string;
  decision_date: string;
  meeting_time: string;
  meeting_place: string;
  agenda: string;
  convener: string;
};

const BLANK = "[à compléter]";
export const frenchDay = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

/** The agenda the client typed, one item per line; the decision's subject when nothing was typed. */
export function agendaItems(d: Pick<DraftSource, "agenda" | "title">) {
  const items = d.agenda
    .split("\n")
    .map((line) => line.replace(/^\s*(\d+[.)]|[-•*])\s*/, "").trim())
    .filter(Boolean);
  return items.length ? items : [d.title];
}

const heading = (d: DraftSource) => [d.company || "[Dénomination sociale]", "[Forme, capital social, siège social, RCCM]"];

/** A draft notice of meeting built from the decision's entries; blanks stay visible so nothing is invented. */
export function convocationDraft(d: DraftSource) {
  return [
    "PROJET DE CONVOCATION — à faire valider par le cabinet avant tout envoi",
    "",
    ...heading(d),
    "",
    `CONVOCATION — ${d.kind.toUpperCase()}`,
    "",
    "Madame, Monsieur,",
    "",
    `Nous avons l’honneur de vous convoquer à la réunion (${d.kind.toLowerCase()}) qui se tiendra :`,
    "",
    `Date : ${frenchDay(d.decision_date)}`,
    `Heure : ${d.meeting_time ? d.meeting_time.replace(":", " h ") : BLANK}`,
    `Lieu : ${d.meeting_place || BLANK}`,
    "",
    "Ordre du jour :",
    ...agendaItems(d).map((item, i) => `${i + 1}. ${item}`),
    "",
    "Les documents relatifs à cet ordre du jour sont tenus à votre disposition dans les conditions prévues par la loi et les statuts.",
    "",
    "Si vous ne pouvez assister à la réunion, vous pouvez vous y faire représenter dans les conditions prévues par la loi et les statuts.",
    "",
    "Fait à [lieu], le [date d’envoi]",
    "",
    d.convener || "[Nom et qualité de l’auteur de la convocation]",
    "[Signature]",
  ].join("\n");
}

/** A minutes outline for the decision: its template's headings to fill in, and one resolution per agenda item. */
export function minutesDraft(d: DraftSource, resolutions: Resolution[] = []) {
  const template = MINUTES_TEMPLATES.find((m) => m.kind === d.kind) ?? MINUTES_TEMPLATES[MINUTES_TEMPLATES.length - 1];
  return [
    "PROJET DE PROCÈS-VERBAL — trame à compléter et à faire valider par le cabinet avant signature",
    "",
    ...heading(d),
    "",
    `PROCÈS-VERBAL — ${d.kind.toUpperCase()} DU ${frenchDay(d.decision_date).toUpperCase()}`,
    `Objet : ${d.title}`,
    "",
    ...(template?.sections ?? []).flatMap((section, i) => [`${i + 1}. ${section}`, BLANK, ""]),
    "Points de l’ordre du jour à traiter :",
    ...(resolutions.length
      ? resolutions.flatMap((r, i) => [
          `Résolution n° ${i + 1} — ${r.title}`,
          r.body || "[texte de la résolution à compléter]",
          `Voix pour : ${r.votes_for ?? BLANK} ; contre : ${r.votes_against ?? BLANK} ; abstentions : ${r.abstentions ?? BLANK}`,
          "[Résultat juridique du vote à établir par le cabinet selon la loi et les statuts — aucune adoption automatique]",
          "",
        ])
      : agendaItems(d).map((item, i) => `Résolution n° ${i + 1} — ${item} : [texte de la résolution et résultat du vote]`)),
    "",
    "[Signatures]",
  ].join("\n");
}

export type AttendanceLine = { name: string; capacity: string; shares: number | null; presence: string; proxy: string };

/** A draft attendance sheet for the meeting, one line per participant with room to sign. */
export function attendanceDraft(d: DraftSource, entries: AttendanceLine[]) {
  return [
    "PROJET DE FEUILLE DE PRÉSENCE — à faire valider par le cabinet ; seule la feuille signée fait foi",
    "",
    ...heading(d),
    "",
    `FEUILLE DE PRÉSENCE — ${d.kind.toUpperCase()} DU ${frenchDay(d.decision_date).toUpperCase()}`,
    `Objet : ${d.title}`,
    "",
    ...entries.flatMap((e, i) => [
      `${i + 1}. ${e.name}${e.capacity ? `, ${e.capacity}` : ""}`,
      `   Parts ou actions : ${e.shares ?? BLANK}`,
      `   ${e.presence}${e.presence === "Représenté" ? ` par ${e.proxy || BLANK}` : ""}`,
      `   Signature : ${e.presence === "Absent" ? "—" : "[signature]"}`,
      "",
    ]),
    "Feuille certifiée par : [nom, qualité et signature]",
  ].join("\n");
}
