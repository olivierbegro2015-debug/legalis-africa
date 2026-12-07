import { describe, expect, it } from "vitest";
import { actionState, prospectOverview, sortProspects, suggestedAction } from "@/lib/prospects";

const today = new Date("2026-12-07T12:00:00Z");

describe("suivi des prospects", () => {
  it("situe la prochaine action par rapport à aujourd'hui", () => {
    expect(actionState({ status: "contacté", next_action_on: "2026-12-06" }, today)).toBe("en retard");
    expect(actionState({ status: "contacté", next_action_on: "2026-12-07" }, today)).toBe("aujourd’hui");
    expect(actionState({ status: "contacté", next_action_on: "2026-12-08" }, today)).toBe("à venir");
    expect(actionState({ status: "nouveau", next_action_on: null }, today)).toBe("à planifier");
  });

  it("un prospect gagné ou perdu n'a plus d'action à faire", () => {
    expect(actionState({ status: "gagné", next_action_on: "2026-12-01" }, today)).toBe("clos");
    expect(actionState({ status: "perdu", next_action_on: null }, today)).toBe("clos");
    expect(suggestedAction("gagné")).toBe("");
  });

  it("met les actions en retard en tête et les prospects clos à la fin", () => {
    const rows = [
      { company: "Clos", status: "perdu", next_action_on: null },
      { company: "Plus tard", status: "rendez-vous", next_action_on: "2026-12-20" },
      { company: "Retard", status: "contacté", next_action_on: "2026-12-01" },
      { company: "Sans date", status: "nouveau", next_action_on: null },
    ];
    expect(sortProspects(rows, today).map((r) => r.company)).toEqual(["Retard", "Sans date", "Plus tard", "Clos"]);
    expect(prospectOverview(rows, today)).toEqual({ open: 3, late: 1, toPlan: 1, won: 0 });
  });
});
