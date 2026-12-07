// The permanent legal file of a client's company. Safe to use in the browser.
export const LEGAL_FORMS = [
  "SARL",
  "SARL unipersonnelle",
  "SA",
  "SAS",
  "SAS unipersonnelle",
  "SNC",
  "GIE",
  "Entreprise individuelle",
  "Autre forme",
] as const;

/** Company-law operations a client can ask the firm to handle; each one opens a request the firm qualifies. */
export const LEGAL_OPERATIONS = [
  "Secrétariat juridique annuel",
  "Assemblée générale et procès-verbal",
  "Modification des statuts",
  "Opération sur le capital social",
  "Transformation ou restructuration",
  "Dissolution et liquidation",
] as const;

/**
 * Next annual meeting to plan: the accounts are approved within six months of the financial year's end.
 * Indicative only — the firm confirms it for the company's form and articles. None for a sole proprietorship.
 */
export function annualMeeting(legalForm: string, yearEndMonth: number, today: Date) {
  if (legalForm === "Entreprise individuelle") return null;
  for (let year = today.getUTCFullYear() - 1; ; year++) {
    const closing = new Date(Date.UTC(year, yearEndMonth, 0));
    const deadline = new Date(Date.UTC(year, yearEndMonth + 6, 0));
    if (deadline.getTime() >= Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())) {
      return { closing, deadline };
    }
  }
}
