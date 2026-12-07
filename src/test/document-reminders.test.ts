import { describe, expect, it } from "vitest";
import { daysSince, isLastReminder, onePerClient, reminderStep } from "@/lib/document-reminders";

describe("relances documentaires", () => {
  it("relance à 3, 7 et 14 jours", () => {
    expect(reminderStep(2, [])).toBeNull();
    expect(reminderStep(3, [])).toBe(1);
    expect(reminderStep(6, [1])).toBeNull();
    expect(reminderStep(7, [1])).toBe(2);
    expect(reminderStep(14, [1, 2])).toBe(3);
  });

  it("s'arrête après la troisième relance", () => {
    expect(reminderStep(40, [1, 2, 3])).toBeNull();
    expect(isLastReminder(3)).toBe(true);
    expect(isLastReminder(2)).toBe(false);
  });

  it("n'envoie jamais une relance antérieure après une plus récente", () => {
    expect(reminderStep(20, [])).toBe(3);
    expect(reminderStep(20, [3])).toBeNull();
  });

  it("compte les jours entiers depuis la demande", () => {
    expect(daysSince("2026-12-04T12:00:00Z", new Date("2026-12-07T12:00:00Z"))).toBe(3);
    expect(daysSince("2026-12-04T13:00:00Z", new Date("2026-12-07T12:00:00Z"))).toBe(2);
  });

  it("un seul e-mail par client et par jour", () => {
    const due = onePerClient(
      [
        { userId: "a", requestedAt: "2026-12-02", step: 1 },
        { userId: "a", requestedAt: "2026-11-20", step: 3 },
        { userId: "b", requestedAt: "2026-12-01", step: 1 },
        { userId: "c", requestedAt: "2026-12-01", step: 1 },
      ],
      new Set(["c"]),
    );
    expect(due).toEqual([
      { userId: "a", requestedAt: "2026-11-20", step: 3 },
      { userId: "b", requestedAt: "2026-12-01", step: 1 },
    ]);
  });
});
