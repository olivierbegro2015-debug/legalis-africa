import { createHmac, timingSafeEqual } from "node:crypto";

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
  /** A deliberate check of the alert path, labelled as such in the e-mail. */
  test?: boolean;
};

export type ReportOutcome = "journalised" | "not_published_site" | "already_alerted" | "alert_requested";

/**
 * Journalises a failure and, on the published site, e-mails the firm once per hour for the same
 * failure. The e-mail says where and what kind, never the message, the address or the data.
 */
export async function reportFailure(request: Request, failure: Failure): Promise<ReportOutcome> {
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
    if (!worthy) return "journalised";
    if (!isProductionHost(url.hostname)) return "not_published_site";
    const now = new Date();
    const key = alertKey(`${failure.event}|${route}|${failure.status ?? ""}|${facts?.name ?? ""}`, now);
    if (alreadyAlerted.has(key)) return "already_alerted";
    alreadyAlerted.add(key);
    await alertFirm(
      key,
      failure.test ? "Essai d’alerte du site" : "Erreur détectée sur le site",
      [
        `Endroit : ${route}`,
        `Nature : ${facts?.name ?? "réponse en erreur"}${failure.status ? ` (code ${failure.status})` : ""}`,
        `Heure (UTC) : ${now.toISOString().slice(0, 16).replace("T", " ")}`,
        "Aucune donnée de client ne figure dans ce message. Le détail technique, masqué, est dans le journal du site.",
        "Une même erreur ne donne qu’un message par heure.",
      ],
      "/tri",
    );
    return "alert_requested";
  } catch {
    // Reporting must never turn one failure into two.
    return "journalised";
  }
}

/** Header `t=<unix seconds>,v1=<hex hmac of "alert-test:<t>">`, accepted for five minutes. */
export function opsSignatureValid(header: string, secret: string, now: Date): boolean {
  const match = /^t=(\d{9,11}),v1=([0-9a-f]{64})$/.exec(header);
  if (!match || !secret) return false;
  const [, timestamp = "", given = ""] = match;
  if (Math.abs(now.getTime() / 1000 - Number(timestamp)) > 300) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(`alert-test:${timestamp}`).digest("hex"));
  const received = Buffer.from(given);
  return expected.length === received.length && timingSafeEqual(expected, received);
}
