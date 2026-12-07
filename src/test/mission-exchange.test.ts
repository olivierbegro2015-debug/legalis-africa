import { describe, expect, it } from "vitest";
import { documentPath, documentRefusal } from "@/lib/mission-exchange";

describe("documents déposés par le client", () => {
  it("accepte PDF, Word, Excel, JPG et PNG jusqu’à 10 Mo", () => {
    expect(documentRefusal({ size: 1200, type: "application/pdf" })).toBeNull();
    expect(documentRefusal({ size: 10 * 1024 * 1024, type: "image/png" })).toBeNull();
  });

  it("refuse les autres formats, les fichiers vides et ceux de plus de 10 Mo", () => {
    expect(documentRefusal({ size: 1200, type: "application/zip" })).toMatch(/Format non accepté/);
    expect(documentRefusal({ size: 0, type: "application/pdf" })).toBe("Ce fichier est vide.");
    expect(documentRefusal({ size: 10 * 1024 * 1024 + 1, type: "application/pdf" })).toBe(
      "Ce fichier dépasse 10 Mo.",
    );
  });

  it("range chaque fichier dans le dossier du client puis de sa demande", () => {
    expect(documentPath("user-1", "mission-9", "abc", "Statuts société (v2).pdf")).toBe(
      "user-1/mission-9/abc-Statuts-societe-v2-.pdf",
    );
    expect(documentPath("u", "m", "x", "../../secret")).toBe("u/m/x-.._.._secret".replace(/_/g, "-"));
  });
});

describe("actions du client sur sa demande", () => {
  it("n’autorise à compléter ou annuler que tant que la demande est à qualifier", async () => {
    const { clientCanChange } = await import("@/lib/mission-rules");
    expect(clientCanChange("à qualifier")).toBe(true);
    for (const status of ["devis émis", "en cours", "livré", "annulé", "clôturé"]) {
      expect(clientCanChange(status)).toBe(false);
    }
  });
});

describe("rendez-vous à distance souhaité", () => {
  it("garde un créneau à venir et écarte un créneau vide, invalide ou passé", async () => {
    const { meetingWish } = await import("@/lib/mission-rules");
    const now = new Date("2026-12-06T12:00:00Z");
    expect(meetingWish("2026-12-10T09:30:00Z", now)).toBe("2026-12-10T09:30:00.000Z");
    expect(meetingWish("", now)).toBeNull();
    expect(meetingWish("pas une date", now)).toBeNull();
    expect(meetingWish("2026-12-01T09:30:00Z", now)).toBeNull();
  });
});

describe("diagnostic en ligne", () => {
  it("additionne les tarifs « à partir de » : consultation 50 000, contrat 50 000, conformité 100 000", async () => {
    const { recommend } = await import("@/lib/diagnostic");
    const r = recommend(["decision", "contrat", "conformite"]);
    expect(r.recommended.map((s) => s.slug)).toEqual([
      "consultation-juridique",
      "analyse-contractuelle",
      "diagnostic-conformite",
    ]);
    expect(r.from).toBe(200000);
    expect(r.onQuote).toBe(0);
  });

  it("laisse sur devis les prestations sans tarif et propose une offre dès trois domaines", async () => {
    const { recommend } = await import("@/lib/diagnostic");
    expect(recommend(["fiscal"])).toMatchObject({ from: 0, onQuote: 1, suggestOffer: false });
    expect(recommend(["decision", "fiscal", "compta"])).toMatchObject({
      from: 50000,
      onQuote: 2,
      suggestOffer: true,
    });
    expect(recommend([]).recommended).toEqual([]);
  });
});

describe("tableau de bord du client", () => {
  it("ne compte que les données réelles : missions en cours, documents, rendez-vous à venir, actions", async () => {
    const { portalDashboard } = await import("@/lib/portal-dashboard");
    const base = { company: "A", service_slug: "consultation-juridique", preferred_slot: null, documents: 0 };
    const d = portalDashboard(
      [
        { ...base, id: "1", title: "Bail", status: "à qualifier", documents: 2, preferred_slot: "2026-12-10T09:00:00Z" },
        { ...base, id: "2", title: "Statuts", status: "livré", documents: 1, preferred_slot: "2026-12-10T09:00:00Z" },
        { ...base, id: "3", title: "Contrat", status: "devis émis", preferred_slot: "2026-12-01T09:00:00Z" },
        { ...base, id: "4", title: "Contrôle", status: "pièces attendues", service_slug: "controle-mensuel" },
      ],
      [
        {
          id: "c1",
          company: "A",
          status: "ouvert",
          items: [
            { id: "i1", label: "Relevés", status: "attendu", note: "" },
            { id: "i2", label: "Paie", status: "reçu", note: "" },
            { id: "i3", label: "TVA", status: "anomalie", note: "Montant incohérent" },
          ],
        },
        { id: "c0", company: "A", status: "rapport publié", items: [{ id: "i0", label: "Relevés", status: "manquant", note: "" }] },
      ],
      new Date("2026-12-06T12:00:00Z"),
    );
    expect(d.active).toBe(3);
    expect(d.documents).toBe(3);
    expect(d.meetings).toBe(1);
    expect(d.actions.map((a) => `${a.kind}: ${a.detail}`)).toEqual([
      "Pièce à déposer: Relevés",
      "Anomalie à corriger: TVA",
      "Devis à examiner: Contrat",
    ]);
  });
});

describe("calendrier juridique annuel", () => {
  it("place l’assemblée annuelle au plus tard six mois après la clôture de l’exercice", async () => {
    const { annualMeeting } = await import("@/lib/legal-file");
    const iso = (d: Date) => d.toISOString().slice(0, 10);
    const dec = annualMeeting("SARL", 12, new Date("2026-12-07T10:00:00Z"));
    expect(dec && [iso(dec.closing), iso(dec.deadline)]).toEqual(["2026-12-31", "2027-06-30"]);
    const stillOpen = annualMeeting("SA", 12, new Date("2026-06-30T23:00:00Z"));
    expect(stillOpen && iso(stillOpen.deadline)).toBe("2026-06-30");
    const june = annualMeeting("SAS", 6, new Date("2026-12-07T10:00:00Z"));
    expect(june && [iso(june.closing), iso(june.deadline)]).toEqual(["2026-06-30", "2026-12-31"]);
    const feb = annualMeeting("SARL", 8, new Date("2027-03-01T00:00:00Z"));
    expect(feb && [iso(feb.closing), iso(feb.deadline)]).toEqual(["2027-08-31", "2028-02-29"]);
  });

  it("ne prévoit pas d’assemblée pour une entreprise individuelle", async () => {
    const { annualMeeting } = await import("@/lib/legal-file");
    expect(annualMeeting("Entreprise individuelle", 12, new Date("2026-12-07T10:00:00Z"))).toBeNull();
  });
});
