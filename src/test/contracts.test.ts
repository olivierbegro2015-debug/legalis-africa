import { describe, expect, it } from "vitest";
import { contractDeadline, DEFAULT_NOTICE_DAYS } from "@/lib/contracts";

const today = new Date("2026-12-07T10:00:00Z");
const iso = (d: Date | null) => d?.toISOString().slice(0, 10);

describe("échéances du registre des contrats", () => {
  it("le préavis par défaut est prudent : 90 jours", () => expect(DEFAULT_NOTICE_DAYS).toBe(90));
  it("sans date de fin : durée indéterminée, aucune échéance", () =>
    expect(contractDeadline(null, 90, today)).toEqual({ status: "Durée indéterminée", end: null, noticeBy: null }));
  it("le préavis se notifie au plus tard à la date de fin moins le préavis", () =>
    expect(iso(contractDeadline("2027-12-31", 90, today).noticeBy)).toBe("2027-10-02"));
  it("échéance lointaine : en cours", () =>
    expect(contractDeadline("2027-12-31", 90, today).status).toBe("En cours"));
  it("préavis à moins de 60 jours : à surveiller", () =>
    expect(contractDeadline("2027-04-30", 90, today).status).toBe("Préavis à surveiller"));
  it("préavis à notifier aujourd’hui : encore à surveiller", () =>
    expect(contractDeadline("2027-03-07", 90, today).status).toBe("Préavis à surveiller"));
  it("date de préavis passée, contrat non échu : préavis dépassé", () =>
    expect(contractDeadline("2027-01-31", 90, today).status).toBe("Préavis dépassé"));
  it("date de fin passée : échu", () =>
    expect(contractDeadline("2026-12-06", 90, today).status).toBe("Échu"));
});

describe("actions automatiques tirées du registre", () => {
  const c = (id: string, end_date: string | null, auto_renewal = false) => ({
    id,
    title: id,
    end_date,
    notice_days: 90,
    auto_renewal,
  });
  it("signale seulement les préavis proches ou dépassés et les contrats reconduits échus", async () => {
    const { contractActions } = await import("@/lib/contracts");
    const actions = contractActions(
      [
        c("lointain", "2027-12-31"),
        c("proche", "2027-04-30"),
        c("dépassé", "2027-01-31"),
        c("échu", "2026-12-06"),
        c("reconduit", "2026-12-06", true),
        c("indéterminé", null),
      ],
      today,
    );
    expect(actions.map((a) => [a.key, a.kind])).toEqual([
      ["proche", "Préavis de contrat à notifier"],
      ["dépassé", "Préavis de contrat dépassé"],
      ["reconduit", "Contrat reconduit à mettre à jour"],
    ]);
  });
});
