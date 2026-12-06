// Rules for the documents a client adds to a mission request. Safe to use in the browser.
export const DOCUMENT_BUCKET = "mission-documents";
export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
export const ALLOWED_DOCUMENT_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
] as const;

/** French reason a file is refused, or null when it can be added. */
export function documentRefusal(file: { size: number; type: string }): string | null {
  if (!(ALLOWED_DOCUMENT_TYPES as readonly string[]).includes(file.type)) {
    return "Format non accepté. Utilisez un fichier PDF, Word, Excel, JPG ou PNG.";
  }
  if (file.size <= 0) return "Ce fichier est vide.";
  if (file.size > MAX_DOCUMENT_BYTES) return "Ce fichier dépasse 10 Mo.";
  return null;
}

/** Where a client's file is kept: their own folder, then the request, then a unique name. */
export function documentPath(userId: string, missionId: string, unique: string, fileName: string) {
  const safe =
    fileName
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(-80) || "document";
  return `${userId}/${missionId}/${unique}-${safe}`;
}
