import { describe, expect, it } from "vitest";
import { convocationDeadline, convocationStatus, decisionStatus, governanceActions } from "@/lib/governance";
import { agendaItems, convocationDraft, minutesDraft, MINUTES_TEMPLATES } from "@/lib/governance-documents";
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
