import { describe, it, expect } from "vitest";
import { sankofaEventSchema, verifySankofaSignature } from "@/lib/sankofa-webhook";
async function sign(secret: string, ts: string, body: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const bytes = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${ts}.${body}`)),
  );
  return "v1=" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
const secret = "test-only-not-a-production-secret";
const ts = "1796596800";
describe("SANKOFA webhook authentication", () => {
  it("accepts the exact timestamp.body signature", async () =>
    expect(
      await verifySankofaSignature(secret, ts, await sign(secret, ts, "{}"), "{}", 1796596800),
    ).toBe(true));
  it("rejects modified bodies", async () =>
    expect(
      await verifySankofaSignature(
        secret,
        ts,
        await sign(secret, ts, "{}"),
        '{"changed":true}',
        1796596800,
      ),
    ).toBe(false));
  it("rejects signatures older than 300 seconds", async () =>
    expect(
      await verifySankofaSignature(secret, ts, await sign(secret, ts, "{}"), "{}", 1796597101),
    ).toBe(false));
  it("rejects absent signatures", async () =>
    expect(await verifySankofaSignature(secret, ts, null, "{}", 1796596800)).toBe(false));
  it("rejects unexpected personal data in an event", () =>
    expect(
      sankofaEventSchema.safeParse({
        id: "12121212-1212-4212-8212-121212121212",
        event: "dossier.updated",
        businessId: "34343434-3434-4434-8434-343434343434",
        targetId: null,
        occurredAt: "2026-12-06T22:40:00Z",
        apiVersion: "2026-11-11",
        email: "private@example.com",
      }).success,
    ).toBe(false));
});
