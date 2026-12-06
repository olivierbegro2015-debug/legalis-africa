import { z } from "zod";
export const sankofaEventSchema = z
  .object({
    id: z.string().uuid(),
    event: z.enum([
      "dossier.updated",
      "document.created",
      "document.signed",
      "formalization.event",
      "grant.revoked",
    ]),
    businessId: z.string().uuid(),
    targetId: z.string().max(180).nullable(),
    occurredAt: z.string().datetime({ offset: true }),
    apiVersion: z.literal("2026-11-11"),
  })
  .strict();
export async function verifySankofaSignature(
  secret: string,
  timestamp: string | null,
  signature: string | null,
  body: string,
  nowSeconds = Math.floor(Date.now() / 1000),
) {
  if (
    !timestamp ||
    !/^\d{10}$/.test(timestamp) ||
    Math.abs(nowSeconds - Number(timestamp)) > 300 ||
    !signature ||
    !/^v1=[a-f0-9]{64}$/.test(signature)
  )
    return false;
  const bytes = new Uint8Array(
    signature
      .slice(3)
      .match(/.{2}/g)
      ?.map((s) => Number.parseInt(s, 16)) ?? [],
  );
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  return crypto.subtle.verify("HMAC", key, bytes, new TextEncoder().encode(`${timestamp}.${body}`));
}
