// Employee HR documents kept by the firm. Safe to use in the browser; the page itself is reviewer-only.

export const HR_BUCKET = "hr-documents";
export const MAX_HR_FILE_BYTES = 10 * 1024 * 1024;
export const HR_FILE_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
] as const;

/** Working list of categories, to be adjusted by the firm. */
export const HR_CATEGORIES = [
  "Contrat de travail",
  "Avenant",
  "Bulletin de paie",
  "Pièce d’identité",
  "Déclaration CNPS",
  "Attestation ou certificat de travail",
  "Congés et absences",
  "Discipline",
  "Fin de contrat",
  "Autre",
] as const;

/** Why a file cannot be deposited, or null when it can. */
export function hrFileRefusal(file: { type: string; size: number }): string | null {
  if (!(HR_FILE_TYPES as readonly string[]).includes(file.type)) return "Format accepté : PDF, JPG, PNG, Word ou Excel.";
  if (file.size <= 0) return "Ce fichier est vide.";
  if (file.size > MAX_HR_FILE_BYTES) return "Ce fichier dépasse 10 Mo.";
  return null;
}

type Employee = { company: string; full_name: string; hr_documents: { category: string }[] };

/** Employees grouped by company, both in alphabetical order, narrowed by a search on the name or the company. */
export function groupEmployees<T extends Employee>(employees: T[], search = ""): { company: string; employees: T[] }[] {
  const wanted = search.trim().toLocaleLowerCase("fr");
  const groups = new Map<string, T[]>();
  for (const e of employees) {
    if (wanted && !`${e.full_name} ${e.company}`.toLocaleLowerCase("fr").includes(wanted)) continue;
    groups.set(e.company, [...(groups.get(e.company) ?? []), e]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "fr"))
    .map(([company, list]) => ({ company, employees: list.sort((a, b) => a.full_name.localeCompare(b.full_name, "fr")) }));
}

/** Figures shown above the list: counted from the rows, never stored. */
export function hrOverview(employees: Employee[]) {
  return {
    companies: new Set(employees.map((e) => e.company)).size,
    employees: employees.length,
    documents: employees.reduce((n, e) => n + e.hr_documents.length, 0),
    withoutContract: employees.filter((e) => !e.hr_documents.some((d) => d.category === "Contrat de travail")).length,
  };
}
