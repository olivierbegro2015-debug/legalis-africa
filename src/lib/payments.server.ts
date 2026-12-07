import { createHmac, timingSafeEqual } from "node:crypto";
import { COMPANY } from "@/lib/legal";
import { alertFirm } from "@/lib/firm-alerts.server";
import {
  cinetpayOutcome,
  formatFcfa,
  parseWaveSignature,
  waveOutcome,
  type PaymentOutcome,
  type PaymentProvider,
} from "@/lib/payments";

const CINETPAY_API = "https://api-checkout.cinetpay.com/v2/payment";
const WAVE_API = "https://api.wave.com/v1/checkout/sessions";
/** Open attempts older than this are no longer re-checked when a client opens their space. */
export const RECHECK_HOURS = 24;

/** A provider is offered only when the firm's merchant keys for it are stored. */
export function availableProviders(): Record<PaymentProvider, boolean> {
  return {
    // The secret key signs CinetPay's notifications: without it they cannot be verified, so the provider stays off.
    cinetpay: Boolean(process.env["CINETPAY_API_KEY"] && process.env["CINETPAY_SITE_ID"] && process.env["CINETPAY_SECRET_KEY"]),
    wave: Boolean(process.env["WAVE_API_KEY"]),
  };
}

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

type RequestRow = { id: string; amount: number; label: string; status: string };

/** Opens a payment page at the provider for a request still awaiting payment and returns its address. */
export async function startAttempt(request: RequestRow, provider: PaymentProvider): Promise<string> {
  if (!availableProviders()[provider]) throw new Error("Ce moyen de paiement n’est pas activé.");
  const db = await admin();
  const { data: attempt, error } = await db
    .from("payment_attempts")
    .insert({ payment_request_id: request.id, provider })
    .select("id")
    .single();
  if (error || !attempt) throw new Error("Le paiement n’a pas pu être préparé.");
  const back = `${COMPANY.site}/espace-client`;
  try {
    let url = "";
    let ref = "";
    if (provider === "cinetpay") {
      ref = attempt.id.replace(/-/g, "");
      const res = await fetch(CINETPAY_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apikey: process.env["CINETPAY_API_KEY"],
          site_id: process.env["CINETPAY_SITE_ID"],
          transaction_id: ref,
          amount: request.amount,
          currency: "XOF",
          description: "Honoraires LEGALIS AFRICA",
          notify_url: `${COMPANY.site}/api/public/payments/cinetpay`,
          return_url: back,
          channels: "ALL",
          lang: "fr",
        }),
      });
      const body = (await res.json().catch(() => null)) as { data?: { payment_url?: unknown } } | null;
      url = typeof body?.data?.payment_url === "string" ? body.data.payment_url : "";
    } else {
      const res = await fetch(WAVE_API, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env["WAVE_API_KEY"]}` },
        body: JSON.stringify({
          amount: String(request.amount),
          currency: "XOF",
          success_url: back,
          error_url: back,
          client_reference: attempt.id,
        }),
      });
      const body = (await res.json().catch(() => null)) as { id?: unknown; wave_launch_url?: unknown } | null;
      url = typeof body?.wave_launch_url === "string" ? body.wave_launch_url : "";
      ref = typeof body?.id === "string" ? body.id : "";
    }
    if (!url.startsWith("https://") || !ref) throw new Error("provider refused");
    await db.from("payment_attempts").update({ provider_ref: ref }).eq("id", attempt.id);
    return url;
  } catch (failure) {
    console.error("payment attempt not opened", provider, failure instanceof Error ? failure.message : failure);
    await db.from("payment_attempts").update({ status: "échouée", checked_at: new Date().toISOString() }).eq("id", attempt.id);
    throw new Error("Le prestataire de paiement n’a pas répondu. Réessayez plus tard.");
  }
}

/** Asks the provider itself for the state of an attempt; nothing received from a browser or a webhook body is trusted. */
async function providerOutcome(
  provider: string,
  ref: string,
  expected: { amount: number; reference: string },
): Promise<PaymentOutcome> {
  if (provider === "cinetpay") {
    const res = await fetch(`${CINETPAY_API}/check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apikey: process.env["CINETPAY_API_KEY"],
        site_id: process.env["CINETPAY_SITE_ID"],
        transaction_id: ref,
      }),
    });
    return cinetpayOutcome(await res.json().catch(() => null), expected);
  }
  const res = await fetch(`${WAVE_API}/${encodeURIComponent(ref)}`, {
    headers: { Authorization: `Bearer ${process.env["WAVE_API_KEY"]}` },
  });
  if (!res.ok) return "pending";
  return waveOutcome(await res.json().catch(() => null), expected);
}

/**
 * Settles one open attempt from the provider's own answer. A request becomes "payé" only here,
 * once, and only while it is still "demandé".
 */
export async function settleAttempt(attemptId: string): Promise<PaymentOutcome> {
  const db = await admin();
  const { data: attempt } = await db
    .from("payment_attempts")
    .select("id, provider, provider_ref, status, payment_request_id, payment_requests(id, amount, label, status, mission_id)")
    .eq("id", attemptId)
    .maybeSingle();
  const request = attempt?.payment_requests;
  if (!attempt || !request || !attempt.provider_ref) return "pending";
  if (attempt.status === "réussie") return "paid";
  if (attempt.status !== "ouverte") return "failed";
  const provider = attempt.provider as PaymentProvider;
  if (!availableProviders()[provider]) return "pending";
  let outcome: PaymentOutcome = "pending";
  try {
    outcome = await providerOutcome(provider, attempt.provider_ref, { amount: request.amount, reference: attempt.id });
  } catch (failure) {
    console.error("payment check failed", provider, failure instanceof Error ? failure.message : failure);
    return "pending";
  }
  const now = new Date().toISOString();
  if (outcome === "pending") {
    await db.from("payment_attempts").update({ checked_at: now }).eq("id", attempt.id);
    return outcome;
  }
  await db
    .from("payment_attempts")
    .update({ status: outcome === "paid" ? "réussie" : "échouée", checked_at: now })
    .eq("id", attempt.id);
  if (outcome === "paid") {
    const { data: updated } = await db
      .from("payment_requests")
      .update({ status: "payé", paid_at: now, paid_via: provider })
      .eq("id", request.id)
      .eq("status", "demandé")
      .select("id");
    if (updated?.length) {
      await alertFirm(
        `payment-${request.id}`,
        "Paiement confirmé par le prestataire",
        [`Libellé : ${request.label}`, `Montant : ${formatFcfa(request.amount)}`, `Moyen : ${provider === "wave" ? "Wave" : "CinetPay"}`],
        "/tri",
      );
    }
  }
  return outcome;
}

/** Re-checks the recent open attempts of the given requests (used when the client comes back to their space). */
export async function settleOpenAttempts(requestIds: string[]): Promise<number> {
  if (!requestIds.length) return 0;
  const db = await admin();
  const since = new Date(Date.now() - RECHECK_HOURS * 3_600_000).toISOString();
  const { data } = await db
    .from("payment_attempts")
    .select("id")
    .in("payment_request_id", requestIds)
    .eq("status", "ouverte")
    .not("provider_ref", "is", null)
    .gte("created_at", since)
    .limit(10);
  let paid = 0;
  for (const row of data ?? []) if ((await settleAttempt(row.id)) === "paid") paid += 1;
  return paid;
}

/** Finds the attempt a provider notification refers to. */
export async function attemptByRef(provider: PaymentProvider, ref: string): Promise<string | null> {
  const db = await admin();
  const { data } = await db
    .from("payment_attempts")
    .select("id")
    .eq("provider", provider)
    .eq("provider_ref", ref)
    .maybeSingle();
  return data?.id ?? null;
}

/**
 * Checks Wave's signature header against the raw body, within five minutes. Wave signs the timestamp
 * followed by the body; the dotted form is accepted too, since both need the shared secret.
 */
export function waveSignatureValid(header: string, rawBody: string, secret: string, now: Date): boolean {
  const parsed = parseWaveSignature(header);
  if (!parsed || !secret) return false;
  if (Math.abs(now.getTime() / 1000 - Number(parsed.timestamp)) > 300) return false;
  const candidates = [`${parsed.timestamp}${rawBody}`, `${parsed.timestamp}.${rawBody}`].map((message) =>
    Buffer.from(createHmac("sha256", secret).update(message).digest("hex")),
  );
  return parsed.signatures.some((signature) => {
    const given = Buffer.from(signature);
    return candidates.some((c) => c.length === given.length && timingSafeEqual(c, given));
  });
}
