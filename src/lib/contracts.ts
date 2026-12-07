// A client's contract register. Safe to use in the browser.
export const CONTRACT_KINDS = [
  "Bail commercial",
  "Contrat de travail",
  "Fourniture ou prestation",
  "Distribution ou partenariat",
  "Prêt ou financement",
  "Confidentialité",
  "Autre contrat",
] as const;

/** Notice period assumed when the client gives none: a long one, so the reminder comes early rather than late. */
export const DEFAULT_NOTICE_DAYS = 90;
/** A notice deadline closer than this is flagged for attention. */
export const WATCH_DAYS = 60;

export type ContractStatus = "Durée indéterminée" | "Échu" | "Préavis dépassé" | "Préavis à surveiller" | "En cours";

const DAY = 86_400_000;
const utcDay = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());

/**
 * Where a contract stands from the dates the client typed in: last day to give notice (end date minus the
 * notice period) and a status. Indicative only — the contract itself prevails and the firm confirms on review.
 */
export function contractDeadline(
  endDate: string | null,
  noticeDays: number,
  today: Date,
): { status: ContractStatus; end: Date | null; noticeBy: Date | null } {
  if (!endDate) return { status: "Durée indéterminée", end: null, noticeBy: null };
  const end = new Date(`${endDate}T00:00:00Z`);
  const noticeBy = new Date(end.getTime() - noticeDays * DAY);
  const now = utcDay(today);
  const status: ContractStatus =
    end.getTime() < now
      ? "Échu"
      : noticeBy.getTime() < now
        ? "Préavis dépassé"
        : noticeBy.getTime() - now <= WATCH_DAYS * DAY
          ? "Préavis à surveiller"
          : "En cours";
  return { status, end, noticeBy };
}

/**
 * What the client should do about their contracts, worked out on its own from the register:
 * a notice date coming up or missed, or an ended contract that may have renewed tacitly.
 */
export function contractActions(
  contracts: { id: string; title: string; end_date: string | null; notice_days: number; auto_renewal: boolean }[],
  today: Date,
): { key: string; kind: string; detail: string; date: Date }[] {
  const actions = [];
  for (const c of contracts) {
    const d = contractDeadline(c.end_date, c.notice_days, today);
    if (!d.end || !d.noticeBy) continue;
    if (d.status === "Préavis à surveiller") {
      actions.push({ key: c.id, kind: "Préavis de contrat à notifier", detail: c.title, date: d.noticeBy });
    } else if (d.status === "Préavis dépassé") {
      actions.push({ key: c.id, kind: "Préavis de contrat dépassé", detail: c.title, date: d.noticeBy });
    } else if (d.status === "Échu" && c.auto_renewal) {
      actions.push({ key: c.id, kind: "Contrat reconduit à mettre à jour", detail: c.title, date: d.end });
    }
  }
  return actions;
}

/** Signed copies are kept in their own private store, apart from request documents. */
export const SIGNED_COPY_BUCKET = "contract-documents";
export const MAX_SIGNED_COPY_BYTES = 10 * 1024 * 1024;
/** A signed contract is a final document: only formats that cannot be edited casually are accepted. */
export const SIGNED_COPY_TYPES = ["application/pdf", "image/jpeg", "image/png"] as const;

/** French reason a signed copy is refused, or null when it can be deposited. */
export function signedCopyRefusal(file: { size: number; type: string }): string | null {
  if (!(SIGNED_COPY_TYPES as readonly string[]).includes(file.type)) {
    return "Format non accepté. Utilisez un fichier PDF, JPG ou PNG.";
  }
  if (file.size <= 0) return "Ce fichier est vide.";
  if (file.size > MAX_SIGNED_COPY_BYTES) return "Ce fichier dépasse 10 Mo.";
  return null;
}

/** What the client agrees to when signing; stored word for word with each signature. */
export const SIGNATURE_STATEMENT =
  "J’ai lu ce document en entier. Je consens à le signer par voie électronique et je reconnais que cette signature m’engage.";

/** French reason a signature cannot be recorded yet, or null once the signer is named and has explicitly confirmed both points. */
export function signatureRefusal(s: { name: string; read: boolean; consent: boolean }): string | null {
  if (s.name.trim().length < 3) return "Indiquez votre nom et prénom.";
  if (!s.read) return "Confirmez avoir lu le document.";
  if (!s.consent) return "Donnez votre consentement pour signer.";
  return null;
}
