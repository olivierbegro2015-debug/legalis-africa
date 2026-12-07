import { describe, expect, it } from "vitest";
import { ALERT_SLOTS_PER_HOUR, alertKey, alertWorthy, errorFacts, isProductionHost, logLine, redact, routePattern } from "@/lib/ops-log";

describe("journal du site", () => {
  it("masque adresses, jetons, identifiants et numéros", () => {
    const text = redact(
      "client jean.kouassi@exemple.ci tel +225 07 77 34 61 36 Bearer abc.def id 3f2b8c1e-1a2b-4c3d-9e8f-0a1b2c3d4e5f clé sk_live_ABCDEFGHIJKLMNOPQRSTUVWX lien /x?token=secret",
    );
    expect(text).not.toMatch(/exemple\.ci|77 34 61|abc\.def|3f2b8c1e|sk_live|secret/);
    expect(text).toContain("[adresse]");
  });

  it("ne garde que la famille de page", () => {
    expect(routePattern("/api/documents/3f2b8c1e-1a2b-4c3d-9e8f-0a1b2c3d4e5f?x=1")).toBe("/api/documents/:id");
    expect(routePattern("/espace-client")).toBe("/espace-client");
  });

  it("écrit une ligne JSON sans donnée sensible", () => {
    const facts = errorFacts(new TypeError("échec pour awa@exemple.ci"));
    const line = logLine("error", "request.failed", { route: "/tri", status: 500, errorMessage: facts.message }, new Date("2026-12-07T12:00:00Z"));
    const parsed = JSON.parse(line) as Record<string, unknown>;
    expect(parsed).toMatchObject({ ts: "2026-12-07T12:00:00.000Z", level: "error", event: "request.failed", status: 500 });
    expect(line).not.toContain("exemple.ci");
  });

  it("n’alerte que pour une vraie panne", () => {
    expect(alertWorthy({ serverFunction: false, status: 500 })).toBe(true);
    expect(alertWorthy({ serverFunction: false, status: 503 })).toBe(false);
    expect(alertWorthy({ serverFunction: false, status: 401 })).toBe(false);
    expect(alertWorthy({ serverFunction: true, errorName: "TypeError" })).toBe(true);
    expect(alertWorthy({ serverFunction: true, errorName: "Error" })).toBe(false);
  });

  it("limite les alertes par heure et regroupe une même erreur", () => {
    const hour = new Date("2026-12-07T12:10:00Z");
    const keys = new Set(Array.from({ length: 200 }, (_, i) => alertKey(`erreur-${i}`, hour)));
    expect(keys.size).toBeLessThanOrEqual(ALERT_SLOTS_PER_HOUR);
    expect(alertKey("a", hour)).toBe(alertKey("a", new Date("2026-12-07T12:55:00Z")));
    expect(alertKey("a", hour)).not.toBe(alertKey("a", new Date("2026-12-07T13:00:00Z")));
  });

  it("n’alerte que depuis le site publié", () => {
    expect(isProductionHost("legalisafrica1.com")).toBe(true);
    expect(isProductionHost("www.legalisafrica1.com")).toBe(true);
    expect(isProductionHost("localhost")).toBe(false);
    expect(isProductionHost("id-preview--6b5abf61-9b04-4953-8a7b-bcbbed1b8415.lovable.app")).toBe(false);
  });
});

describe("essai d’alerte", () => {
  it("n’accepte qu’une signature récente faite avec la clé", async () => {
    const { createHmac } = await import("node:crypto");
    const { opsSignatureValid } = await import("@/lib/ops-log.server");
    const now = new Date("2026-12-07T12:00:00Z");
    const t = String(now.getTime() / 1000);
    const sign = (secret: string, time: string) => `t=${time},v1=${createHmac("sha256", secret).update(`alert-test:${time}`).digest("hex")}`;
    expect(opsSignatureValid(sign("clef", t), "clef", now)).toBe(true);
    expect(opsSignatureValid(sign("autre", t), "clef", now)).toBe(false);
    expect(opsSignatureValid(sign("clef", String(Number(t) - 900)), "clef", now)).toBe(false);
    expect(opsSignatureValid("", "clef", now)).toBe(false);
  });
});
