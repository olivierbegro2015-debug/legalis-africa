import { describe, expect, it } from "vitest";
import { decisionStatus, governanceActions } from "@/lib/governance";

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
    const d = (id: string, decision_date: string, minutes_done = false) => ({ id, title: id, decision_date, minutes_done });
    const actions = governanceActions(
      [d("pv", "2026-11-01"), d("proche", "2027-01-06"), d("lointaine", "2027-01-07"), d("close", "2026-11-01", true)],
      today,
    );
    expect(actions.map((a) => [a.key, a.kind])).toEqual([
      ["pv", "Procès-verbal à établir"],
      ["proche", "Réunion à préparer"],
    ]);
  });
});
