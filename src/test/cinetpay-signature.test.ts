import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { validCinetpayToken } from "@/lib/cinetpay-signature.server";

const secret = "cle-d-essai";
const fields = { cpm_site_id: "123", cpm_trans_id: "a".repeat(32), cpm_amount: "50000", cpm_currency: "XOF" };
const token = createHmac("sha256", secret).update(`123${"a".repeat(32)}50000XOF`).digest("hex");

describe("notification CinetPay", () => {
  it("n’accepte qu’une notification signée avec la clé du cabinet", () => {
    expect(validCinetpayToken(fields, token, secret)).toBe(true);
    expect(validCinetpayToken(fields, null, secret)).toBe(false);
    expect(validCinetpayToken(fields, token, undefined)).toBe(false);
    expect(validCinetpayToken(fields, token, "autre-cle")).toBe(false);
    expect(validCinetpayToken({ ...fields, cpm_trans_id: "b".repeat(32) }, token, secret)).toBe(false);
  });
});
