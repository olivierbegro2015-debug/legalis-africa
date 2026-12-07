// The companies followed by one client account, and the one being worked on. Safe to use in the browser.

export type CompanyList = { companies: { id: string; name: string }[]; activeId: string | null };

const key = (name: string | null) => (name ?? "").trim().toLocaleLowerCase("fr");

/** Name of the active company, or "" when the account shows every company. */
export function activeCompanyName(list: CompanyList): string {
  return list.companies.find((c) => c.id === list.activeId)?.name ?? "";
}

/**
 * Rows of the active company. With no active company every row is kept, and a row naming no company
 * always stays visible, so a deadline is never hidden by the selection.
 */
export function forCompany<T extends { company: string | null }>(rows: T[], active: string): T[] {
  const wanted = key(active);
  if (!wanted) return rows;
  return rows.filter((r) => !key(r.company) || key(r.company) === wanted);
}

/** Escapes a name for a case-insensitive exact match. */
export const exactPattern = (name: string) => name.trim().replace(/[\\%_]/g, (c) => `\\${c}`);
