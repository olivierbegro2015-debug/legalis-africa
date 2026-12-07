import { createHmac, timingSafeEqual } from "node:crypto";

// Fields CinetPay signs in its notification, in the order its documentation gives for the `x-token` header.
const SIGNED_FIELDS = [
  "cpm_site_id",
  "cpm_trans_id",
  "cpm_trans_date",
  "cpm_amount",
  "cpm_currency",
  "signature",
  "payment_method",
  "cel_phone_num",
  "cpm_phone_prefixe",
  "cpm_language",
  "cpm_version",
  "cpm_payment_config",
  "cpm_page_action",
  "cpm_custom",
  "cpm_designation",
  "cpm_error_message",
] as const;

/** True only when `token` is the HMAC-SHA256 of the notification's signed fields under the firm's CinetPay secret key. */
export function validCinetpayToken(fields: Record<string, unknown>, token: string | null, secret: string | undefined): boolean {
  if (!token || !secret) return false;
  const text = SIGNED_FIELDS.map((name) => {
    const value = fields[name];
    return typeof value === "string" || typeof value === "number" ? String(value) : "";
  }).join("");
  const expected = Buffer.from(createHmac("sha256", secret).update(text).digest("hex"));
  const received = Buffer.from(token.trim().toLowerCase());
  return expected.length === received.length && timingSafeEqual(expected, received);
}
