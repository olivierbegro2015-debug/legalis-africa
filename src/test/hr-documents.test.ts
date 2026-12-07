import { describe, expect, it } from "vitest";
import { groupEmployees, hrFileRefusal, hrOverview } from "@/lib/hr-documents";

const employees = [
  { company: "Beta SA", full_name: "Zadi Paul", hr_documents: [{ category: "Bulletin de paie" }] },
  { company: "Alpha SARL", full_name: "Koné Awa", hr_documents: [{ category: "Contrat de travail" }, { category: "Bulletin de paie" }] },
  { company: "Alpha SARL", full_name: "Aka Jean", hr_documents: [] },
];

describe("documents RH des salariés", () => {
  it("range les salariés par entreprise puis par nom", () => {
    const groups = groupEmployees(employees);
    expect(groups.map((g) => g.company)).toEqual(["Alpha SARL", "Beta SA"]);
    expect(groups[0]?.employees.map((e) => e.full_name)).toEqual(["Aka Jean", "Koné Awa"]);
  });

  it("retrouve un salarié par son nom ou son entreprise", () => {
    expect(groupEmployees(employees, "koné").flatMap((g) => g.employees.map((e) => e.full_name))).toEqual(["Koné Awa"]);
    expect(groupEmployees(employees, "beta")).toHaveLength(1);
    expect(groupEmployees(employees, "inconnu")).toEqual([]);
  });

  it("compte les salariés, les documents et les contrats manquants à partir des lignes", () => {
    expect(hrOverview(employees)).toEqual({ companies: 2, employees: 3, documents: 3, withoutContract: 2 });
  });

  it("refuse un format non prévu ou un fichier de plus de 10 Mo", () => {
    expect(hrFileRefusal({ type: "application/pdf", size: 1000 })).toBeNull();
    expect(hrFileRefusal({ type: "application/zip", size: 1000 })).toBe("Format accepté : PDF, JPG, PNG, Word ou Excel.");
    expect(hrFileRefusal({ type: "application/pdf", size: 10 * 1024 * 1024 + 1 })).toBe("Ce fichier dépasse 10 Mo.");
  });
});
