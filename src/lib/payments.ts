/** Online payment of fees: pure rules shared by the pages and the server. Nothing here talks to a provider. */
export const PAYMENT_PROVIDERS = ["cinetpay", "wave"] as const;
export type PaymentProvider = (typeof PAYMENT_PROVIDERS)[number];
export type PaymentOutcome = "paid" | "failed" | "pending";

export const PROVIDER_LABEL: Record<PaymentProvider, string> = {
  cinetpay: "Payer par Mobile Money ou carte (CinetPay)",
  wave: "Payer avec Wave",
};

/** Amounts are whole FCFA, at least 100 and a multiple of 5 (a CinetPay rule, kept for both providers). */
export function validAmount(amount: number): boolean {
  return Number.isInteger(amount) && amount >= 100 && amount % 5 === 0;
}

export function formatFcfa(amount: number): string {
  return `${new Intl.NumberFormat("fr-FR").format(amount).replace(/\u202f|\u00a0/g, " ")} FCFA`;
}

type Expected = { amount: number; reference: string };

/**
 * Reads CinetPay's answer to a transaction check. Paid only when CinetPay says ACCEPTED
 * for the exact amount in XOF; anything unclear stays pending, never paid.
 */
export function cinetpayOutcome(answer: unknown, expected: Expected): PaymentOutcome {
  const body = (answer ?? {}) as { code?: unknown; data?: { status?: unknown; amount?: unknown; currency?: unknown } };
  const status = body.data?.status;
  if (
    body.code === "00" &&
    status === "ACCEPTED" &&
    Number(body.data?.amount) === expected.amount &&
    body.data?.currency === "XOF"
  )
    return "paid";
  return status === "REFUSED" ? "failed" : "pending";
}

/**
 * Reads a Wave checkout session fetched from Wave. Paid only when the session is complete,
 * the payment succeeded, and amount, currency and our reference all match.
 */
export function waveOutcome(session: unknown, expected: Expected): PaymentOutcome {
  const s = (session ?? {}) as {
    checkout_status?: unknown;
    payment_status?: unknown;
    amount?: unknown;
    currency?: unknown;
    client_reference?: unknown;
  };
  if (
    s.checkout_status === "complete" &&
    s.payment_status === "succeeded" &&
    Number(s.amount) === expected.amount &&
    s.currency === "XOF" &&
    s.client_reference === expected.reference
  )
    return "paid";
  return s.payment_status === "cancelled" || s.checkout_status === "expired" ? "failed" : "pending";
}

/** Splits Wave's signature header ("t=…,v1=…,v1=…") into its timestamp and signatures. */
export function parseWaveSignature(header: string): { timestamp: string; signatures: string[] } | null {
  const parts = header.split(",").map((p) => p.trim().split("="));
  const timestamp = parts.find(([k]) => k === "t")?.[1] ?? "";
  const signatures = parts.filter(([k, v]) => k === "v1" && v).map(([, v]) => v as string);
  return /^\d+$/.test(timestamp) && signatures.length ? { timestamp, signatures } : null;
}
