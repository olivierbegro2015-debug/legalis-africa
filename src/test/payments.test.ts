import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { cinetpayOutcome, formatFcfa, validAmount, waveOutcome } from "@/lib/payments";
import { waveSignatureValid } from "@/lib/payments.server";

const expected = { amount: 50000, reference: "attempt-1" };

describe("paiement des honoraires", () => {
  it("n’accepte que des montants entiers, multiples de 5, à partir de 100 FCFA", () => {
    expect(validAmount(50000)).toBe(true);
    expect(validAmount(100)).toBe(true);
    expect(validAmount(95)).toBe(false);
    expect(validAmount(50001)).toBe(false);
    expect(validAmount(1000.5)).toBe(false);
    expect(formatFcfa(150000)).toBe("150 000 FCFA");
  });

  it("CinetPay : payé seulement si accepté, pour le montant exact en XOF", () => {
    const ok = { code: "00", data: { status: "ACCEPTED", amount: "50000", currency: "XOF" } };
    expect(cinetpayOutcome(ok, expected)).toBe("paid");
    expect(cinetpayOutcome({ ...ok, data: { ...ok.data, amount: "500" } }, expected)).toBe("pending");
    expect(cinetpayOutcome({ ...ok, data: { ...ok.data, currency: "USD" } }, expected)).toBe("pending");
    expect(cinetpayOutcome({ code: "627", data: { status: "REFUSED" } }, expected)).toBe("failed");
    expect(cinetpayOutcome({ code: "662", data: { status: "WAITING_FOR_CUSTOMER" } }, expected)).toBe("pending");
    expect(cinetpayOutcome(null, expected)).toBe("pending");
  });

  it("Wave : payé seulement si la session est terminée, réussie et correspond à la tentative", () => {
    const ok = { checkout_status: "complete", payment_status: "succeeded", amount: "50000", currency: "XOF", client_reference: "attempt-1" };
    expect(waveOutcome(ok, expected)).toBe("paid");
    expect(waveOutcome({ ...ok, client_reference: "other" }, expected)).toBe("pending");
    expect(waveOutcome({ ...ok, amount: "5000" }, expected)).toBe("pending");
    expect(waveOutcome({ ...ok, payment_status: "processing" }, expected)).toBe("pending");
    expect(waveOutcome({ checkout_status: "expired", payment_status: "processing" }, expected)).toBe("failed");
    expect(waveOutcome({ checkout_status: "open", payment_status: "cancelled" }, expected)).toBe("failed");
  });

  it("Wave : refuse une notification mal signée ou trop ancienne", () => {
    const now = new Date("2026-12-07T12:00:00Z");
    const t = String(Math.floor(now.getTime() / 1000));
    const body = '{"data":{"id":"cos-1"}}';
    const sign = (ts: string, secret: string) => createHmac("sha256", secret).update(ts + body).digest("hex");
    expect(waveSignatureValid(`t=${t},v1=${sign(t, "secret")}`, body, "secret", now)).toBe(true);
    expect(waveSignatureValid(`t=${t},v1=${sign(t, "autre")}`, body, "secret", now)).toBe(false);
    expect(waveSignatureValid(`t=${t},v1=${sign(t, "secret")}`, body + " ", "secret", now)).toBe(false);
    const old = String(Number(t) - 3600);
    expect(waveSignatureValid(`t=${old},v1=${sign(old, "secret")}`, body, "secret", now)).toBe(false);
    expect(waveSignatureValid("", body, "secret", now)).toBe(false);
  });
});
