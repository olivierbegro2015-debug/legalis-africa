import { describe, expect, it } from "vitest";
import { assignmentLabel, delayOverview, waitingDays, waitingLabel } from "@/lib/triage-delays";

const now = new Date("2026-12-07T12:00:00Z");

describe("contrôle des délais du tri", () => {
  it("compte les jours entiers écoulés depuis la réception", () => {
    expect(waitingDays("2026-12-07T08:00:00Z", now)).toBe(0);
    expect(waitingDays("2026-12-06T11:00:00Z", now)).toBe(1);
    expect(waitingDays("2026-12-01T12:00:00Z", now)).toBe(6);
    expect(waitingDays("2026-12-08T12:00:00Z", now)).toBe(0);
  });

  it("ne retient que les demandes encore à qualifier", () => {
    const rows = [
      { status: "à qualifier", created_at: "2026-12-06T11:00:00Z" },
      { status: "à qualifier", created_at: "2026-12-02T11:00:00Z" },
      { status: "annulée", created_at: "2026-11-01T11:00:00Z" },
    ];
    expect(delayOverview(rows, now)).toEqual({ waiting: 2, oldestDays: 5 });
    expect(delayOverview([rows[2]!], now)).toEqual({ waiting: 0, oldestDays: null });
  });

  it("formule l’attente en français", () => {
    expect(waitingLabel(0)).toBe("reçue aujourd’hui");
    expect(waitingLabel(1)).toBe("en attente depuis 1 jour");
    expect(waitingLabel(4)).toBe("en attente depuis 4 jours");
  });

  it("dit qui est responsable d’une demande, sans nommer un autre compte", () => {
    expect(assignmentLabel(null, "moi")).toBe("Non affectée");
    expect(assignmentLabel("moi", "moi")).toBe("Affectée à vous");
    expect(assignmentLabel("autre", "moi")).toBe("Affectée à un autre membre du cabinet");
  });
});
