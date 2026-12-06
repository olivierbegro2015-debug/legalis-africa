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
