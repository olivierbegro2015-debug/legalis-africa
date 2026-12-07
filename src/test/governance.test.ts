import { describe, expect, it } from "vitest";
import {
  attendanceSummary,
  convocationDeadline,
  convocationStatus,
  decisionStatus,
  governanceActions,
  reusableAttendance,
} from "@/lib/governance";
import { agendaItems, attendanceDraft, convocationDraft, minutesDraft, MINUTES_TEMPLATES } from "@/lib/governance-documents";
import { DECISION_KINDS } from "@/lib/governance";

const today = new Date("2026-12-07T10:00:00Z");

describe("registre des décisions", () => {
  it("une réunion future est à venir", () => expect(decisionStatus("2026-12-20", false, today)).toBe("Réunion à venir"));
  it("une décision tenue sans procès-verbal demande son procès-verbal, dès le jour même", () => {
    expect(decisionStatus("2026-12-07", false, today)).toBe("Procès-verbal à établir");
    expect(decisionStatus("2026-06-30", false, today)).toBe("Procès-verbal à établir");
  });
  it("le procès-verbal établi clôt la décision", () =>
    expect(decisionStatus("2026-06-30", true, today)).toBe("Procès-verbal établi"));
  it("les actions remontent seules : procès-verbal manquant, réunion dans les 30 jours", () => {
    const d = (id: string, decision_date: string, minutes_done = false) => ({
      id,
      title: id,
      kind: "Décision de la gérance",
      decision_date,
      minutes_done,
      convocation_sent_on: null,
    });
    const actions = governanceActions(
      [d("pv", "2026-11-01"), d("proche", "2027-01-06"), d("lointaine", "2027-01-07"), d("close", "2026-11-01", true)],
      today,
    );
    expect(actions.map((a) => [a.key, a.kind])).toEqual([
      ["pv", "Procès-verbal à établir"],
      ["proche", "Réunion à préparer"],
    ]);
  });

  const meeting = (decision_date: string, convocation_sent_on: string | null = null, kind = "Assemblée générale ordinaire") => ({
    id: "ag",
    title: "Approbation des comptes",
    kind,
    decision_date,
    minutes_done: false,
    convocation_sent_on,
  });
  it("le repère d’envoi de la convocation tombe 15 jours avant la réunion", () =>
    expect(convocationDeadline("2026-12-30").toISOString().slice(0, 10)).toBe("2026-12-15"));
  it("la convocation suit seule son état : à envoyer, repère dépassé, envoyée", () => {
    expect(convocationStatus(meeting("2026-12-30"), today)).toBe("Convocation à envoyer");
    expect(convocationStatus(meeting("2026-12-22"), today)).toBe("Convocation à envoyer");
    expect(convocationStatus(meeting("2026-12-21"), today)).toBe("Repère d’envoi dépassé");
    expect(convocationStatus(meeting("2026-12-21", "2026-12-01"), today)).toBe("Convocation envoyée");
  });
  it("pas de convocation pour une décision de gérance ou d’associé unique, ni pour une réunion passée", () => {
    expect(convocationStatus(meeting("2026-12-30", null, "Décision de la gérance"), today)).toBeNull();
    expect(convocationStatus(meeting("2026-12-30", null, "Décision de l’associé unique"), today)).toBeNull();
    expect(convocationStatus(meeting("2026-11-01"), today)).toBeNull();
  });
  it("une assemblée proche demande d’abord sa convocation, puis sa préparation une fois la convocation envoyée", () => {
    const [toSend] = governanceActions([meeting("2026-12-30")], today);
    expect(toSend?.kind).toBe("Convocation à envoyer");
    expect(toSend?.date.toISOString().slice(0, 10)).toBe("2026-12-15");
    expect(governanceActions([meeting("2026-12-30", "2026-12-05")], today)[0]?.kind).toBe("Réunion à préparer");
  });
});

describe("projets de convocation et trames de procès-verbaux", () => {
  const source = {
    company: "Société Essai SARL",
    kind: "Assemblée générale ordinaire",
    title: "Approbation des comptes 2025",
    decision_date: "2026-12-30",
    meeting_time: "10:00",
    meeting_place: "Siège social, Abidjan",
    agenda: "1. Rapport de gestion\n- Approbation des comptes\n\nAffectation du résultat",
    convener: "Awa Koné, gérante",
  };
  it("chaque type de décision a son modèle de procès-verbal", () =>
    expect(MINUTES_TEMPLATES.map((m) => m.kind)).toEqual([...DECISION_KINDS]));
  it("l’ordre du jour reprend une ligne par point, sans les numéros saisis ; à défaut l’objet de la décision", () => {
    expect(agendaItems(source)).toEqual(["Rapport de gestion", "Approbation des comptes", "Affectation du résultat"]);
    expect(agendaItems({ agenda: "", title: "Approbation des comptes 2025" })).toEqual(["Approbation des comptes 2025"]);
  });
  it("le projet de convocation reprend les saisies et se présente comme un projet à valider", () => {
    const text = convocationDraft(source);
    expect(text).toContain("PROJET DE CONVOCATION — à faire valider par le cabinet avant tout envoi");
    expect(text).toContain("Société Essai SARL");
    expect(text).toContain("Date : 30 décembre 2026");
    expect(text).toContain("Heure : 10 h 00");
    expect(text).toContain("Lieu : Siège social, Abidjan");
    expect(text).toContain("2. Approbation des comptes");
    expect(text).toContain("Awa Koné, gérante");
  });
  it("ce qui n’a pas été saisi reste à compléter, rien n’est inventé", () => {
    const text = convocationDraft({ ...source, meeting_time: "", meeting_place: "", convener: "" });
    expect(text).toContain("Heure : [à compléter]");
    expect(text).toContain("Lieu : [à compléter]");
    expect(text).toContain("[Nom et qualité de l’auteur de la convocation]");
  });
  it("la trame de procès-verbal suit le modèle du type de décision et prévoit une résolution par point", () => {
    const text = minutesDraft(source);
    expect(text).toContain("à faire valider par le cabinet avant signature");
    expect(text).toContain("2. Associés présents ou représentés et quorum");
    expect(text).toContain("Résolution n° 3 — Affectation du résultat");
    expect(minutesDraft({ ...source, kind: "Décision de la gérance" })).toContain("1. Identité et qualité du ou des gérants");
  });
});

describe("feuilles de présence", () => {
  const sheet = [
    { position: 0, name: "Awa Koné", capacity: "Associée gérante", shares: 600, presence: "Présent", proxy: "" },
    { position: 1, name: "Yao Kouassi", capacity: "Associé", shares: 300, presence: "Représenté", proxy: "Awa Koné" },
    { position: 2, name: "Marie Bamba", capacity: "Associée", shares: 100, presence: "Absent", proxy: "" },
  ];
  it("compte les présents, représentés et absents, et la part du capital présente ou représentée", () =>
    expect(attendanceSummary(sheet)).toEqual({
      present: 1,
      represented: 1,
      absent: 1,
      heldShares: 900,
      totalShares: 1000,
      percent: 90,
    }));
  it("sans parts saisies, aucun pourcentage n’est avancé", () =>
    expect(attendanceSummary([{ presence: "Présent", shares: null }]).percent).toBeNull());
  it("la feuille se reprend depuis la dernière réunion de la même entreprise, jamais d’une autre", () => {
    const d = (id: string, company: string, decision_date: string, governance_attendance = sheet) => ({
      id,
      company,
      decision_date,
      governance_attendance,
    });
    const all = [
      d("ancienne", "Alpha", "2025-06-30", [sheet[2]!]),
      d("recente", "Alpha", "2026-06-30", [sheet[1]!, sheet[0]!]),
      d("autre", "Beta", "2026-11-01"),
      d("nouvelle", "Alpha", "2026-12-30", []),
    ];
    expect(reusableAttendance(all, { id: "nouvelle", company: "Alpha" }).map((e) => e.name)).toEqual([
      "Awa Koné",
      "Yao Kouassi",
    ]);
    expect(reusableAttendance(all, { id: "x", company: "Gamma" })).toEqual([]);
  });
  it("le projet de feuille reprend chaque participant, son représentant et la place de la signature", () => {
    const text = attendanceDraft(
      {
        company: "Alpha",
        kind: "Assemblée générale ordinaire",
        title: "Approbation des comptes",
        decision_date: "2026-12-30",
        meeting_time: "",
        meeting_place: "",
        agenda: "",
        convener: "",
      },
      sheet,
    );
    expect(text).toContain("seule la feuille signée fait foi");
    expect(text).toContain("1. Awa Koné, Associée gérante");
    expect(text).toContain("Représenté par Awa Koné");
    expect(text).toContain("Parts ou actions : 100");
  });
});

describe("adresse de réception de la convocation", () => {
  it("une adresse confirmée est retenue, en minuscules", async () => {
    const { confirmedAccountEmail } = await import("@/lib/governance");
    expect(confirmedAccountEmail({ email: "Client@Exemple.ci", email_confirmed_at: "2026-12-01T10:00:00Z" })).toBe("client@exemple.ci");
  });
  it("aucun envoi sans confirmation de l’adresse du compte", async () => {
    const { confirmedAccountEmail } = await import("@/lib/governance");
    expect(confirmedAccountEmail({ email: "client@exemple.ci", email_confirmed_at: null })).toBeNull();
    expect(confirmedAccountEmail({ email: "client@exemple.ci" })).toBeNull();
    expect(confirmedAccountEmail({ email: null, email_confirmed_at: "2026-12-01T10:00:00Z" })).toBeNull();
    expect(confirmedAccountEmail({ email: "pas-une-adresse", email_confirmed_at: "2026-12-01T10:00:00Z" })).toBeNull();
    expect(confirmedAccountEmail(null)).toBeNull();
  });
});

describe("limite d’envoi des convocations", () => {
  it("au plus 3 envois par réunion", async () => {
    const { convocationLimitReached } = await import("@/lib/governance");
    expect(convocationLimitReached({ meeting: 3, day: 3 })).toBeNull();
    expect(convocationLimitReached({ meeting: 4, day: 4 })).toBe("meeting");
  });
  it("au plus 10 envois par compte et par jour", async () => {
    const { convocationLimitReached } = await import("@/lib/governance");
    expect(convocationLimitReached({ meeting: 1, day: 10 })).toBeNull();
    expect(convocationLimitReached({ meeting: 1, day: 11 })).toBe("day");
  });
});
