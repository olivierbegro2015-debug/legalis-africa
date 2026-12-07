import { alertFirm } from "@/lib/firm-alerts.server";
import { alertKey, alertWorthy, errorFacts, isProductionHost, logLine, routePattern, type LogFields, type LogLevel } from "@/lib/ops-log";

const alreadyAlerted = new Set<string>();

/** Writes one structured line in the site's journal. Never throws. */
export function logEvent(level: LogLevel, event: string, fields: LogFields = {}) {
  try {
    const line = logLine(level, event, fields, new Date());
    if (level === "error") console.error(line);
    else if (level === "warn") console.warn(line);
    else console.log(line);
  } catch {
    // The journal must never break the request it describes.
  }
}

type Failure = {
  event: string;
  status?: number;
  error?: unknown;
  /** Name of the server function, when the failure happened inside one. */
  serverFunction?: string;
  durationMs?: number;
};

/**
 * Journalises a failure and, on the published site, e-mails the firm once per hour for the same
 * failure. The e-mail says where and what kind, never the message, the address or the data.
 */
export async function reportFailure(request: Request, failure: Failure) {
  try {
    const url = new URL(request.url);
    const route = failure.serverFunction ? `fonction ${failure.serverFunction}` : routePattern(url.pathname);
    const facts = failure.error === undefined ? null : errorFacts(failure.error);
    const worthy = alertWorthy({
      serverFunction: Boolean(failure.serverFunction),
      ...(failure.status === undefined ? {} : { status: failure.status }),
      ...(facts ? { errorName: facts.name } : {}),
    });
    logEvent(worthy ? "error" : "warn", failure.event, {
      route,
      method: request.method,
      status: failure.status,
      durationMs: failure.durationMs,
      ray: request.headers.get("cf-ray"),
      errorName: facts?.name,
      errorMessage: facts?.message,
      trace: facts?.trace,
    });
    if (!worthy || !isProductionHost(url.hostname)) return;
    const now = new Date();
    const key = alertKey(`${failure.event}|${route}|${failure.status ?? ""}|${facts?.name ?? ""}`, now);
    if (alreadyAlerted.has(key)) return;
    alreadyAlerted.add(key);
    await alertFirm(
      key,
      "Erreur détectée sur le site",
      [
        `Endroit : ${route}`,
        `Nature : ${facts?.name ?? "réponse en erreur"}${failure.status ? ` (code ${failure.status})` : ""}`,
        `Heure (UTC) : ${now.toISOString().slice(0, 16).replace("T", " ")}`,
        "Aucune donnée de client ne figure dans ce message. Le détail technique, masqué, est dans le journal du site.",
        "Une même erreur ne donne qu’un message par heure.",
      ],
      "/tri",
    );
  } catch {
    // Reporting must never turn one failure into two.
  }
}
