import { COMPANY } from "@/lib/legal";

/**
 * Rules for the site's technical journal and error alerts. Pure, so they are tested:
 * what is written never carries an address, a token, an identifier or a phone number.
 */
export type LogLevel = "info" | "warn" | "error";
export type LogFields = Record<string, string | number | boolean | null | undefined>;

/** At most this many different error e-mails leave per hour, whatever happens on the site. */
export const ALERT_SLOTS_PER_HOUR = 5;
const TEXT_LIMIT = 300;
const STACK_LIMIT = 1_500;
/** Programming faults: the only server-function failures worth an e-mail (a refusal or a failed save is journalised only). */
const FAULT_NAMES = ["TypeError", "ReferenceError", "RangeError", "SyntaxError"];
const PUBLISHED_HOSTS = ["new-home-for-apps.lovable.app"];

/** Masks anything that could identify a person or open an account. */
export function redact(value: string, limit = TEXT_LIMIT): string {
  return value
    .replace(/\b(?:Bearer|Basic)\s+\S+/gi, "[jeton]")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[adresse]")
    .replace(/\beyJ[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+){1,2}/g, "[jeton]")
    .replace(/\?[^\s"')]*/g, "")
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, "[id]")
    .replace(/\b[A-Za-z0-9_-]{24,}\b/g, "[jeton]")
    .replace(/\+?\d[\d\s.-]{7,}\d/g, "[numéro]")
    .slice(0, limit);
}

/** The page family, never the exact address: identifiers and search values are dropped. */
export function routePattern(pathname: string): string {
  const path = pathname.split(/[?#]/)[0] ?? "";
  return path
    .split("/")
    .map((part) => (/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(part) || /^\d+$/.test(part) || part.length >= 20 ? ":id" : part))
    .join("/")
    .slice(0, 120) || "/";
}

/** Name, masked message and masked trace of a failure. */
export function errorFacts(error: unknown): { name: string; message: string; trace: string } {
  if (error instanceof Error) {
    return {
      name: redact(error.name || "Error", 60),
      message: redact(error.message),
      trace: redact((error.stack ?? "").split("\n").slice(1).join("\n"), STACK_LIMIT),
    };
  }
  return { name: "NonError", message: redact(typeof error === "string" ? error : "valeur non textuelle"), trace: "" };
}

/** One journal line: a single JSON object with fixed keys first and masked text values. */
export function logLine(level: LogLevel, event: string, fields: LogFields, now: Date): string {
  const safe: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value === "string") safe[key] = key === "trace" ? redact(value, STACK_LIMIT) : redact(value);
    else if (typeof value === "number" || typeof value === "boolean") safe[key] = value;
  }
  return JSON.stringify({ ts: now.toISOString(), level, event, ...safe });
}

/** Alerts leave only from the published site, never from a preview or a test. */
export function isProductionHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  const main = new URL(COMPANY.site).hostname;
  return host === main || host === `www.${main}` || PUBLISHED_HOSTS.includes(host);
}

/** Whether a failure deserves an e-mail on top of its journal line. */
export function alertWorthy(failure: { serverFunction: boolean; status?: number; errorName?: string }): boolean {
  if (failure.serverFunction) return FAULT_NAMES.includes(failure.errorName ?? "");
  return (failure.status ?? 0) >= 500 && failure.status !== 503;
}

/**
 * Send key of an alert: the same failure gives the same key for the whole hour, and every
 * failure falls into one of a few hourly slots, so the firm's mailbox cannot be flooded.
 */
export function alertKey(signature: string, now: Date): string {
  let hash = 0;
  for (let i = 0; i < signature.length; i += 1) hash = (hash * 31 + signature.charCodeAt(i)) >>> 0;
  return `site-error-${now.toISOString().slice(0, 13)}-${hash % ALERT_SLOTS_PER_HOUR}`;
}
