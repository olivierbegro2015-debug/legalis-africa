import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { AUDIT_ACTIONS, auditActor, auditLabel } from "@/lib/audit";

describe("journal d’audit", () => {
  it("nomme chaque action inscrite par la base", () => {
    const sql = readFileSync("drizzle/migrations/0027_audit_log.sql", "utf8");
    const codes = [...sql.matchAll(/'([a-z]+\.[a-z_]+)'/g)].map((m) => m[1] ?? "");
    expect(codes.length).toBeGreaterThan(15);
    for (const code of codes) expect(AUDIT_ACTIONS[code], code).toBeTruthy();
  });

  it("ajoute le nouvel état et n’efface jamais une action inconnue", () => {
    expect(auditLabel("payment.status_changed", "payé")).toBe("État d’un paiement modifié : payé");
    expect(auditLabel("contract.signed")).toBe("Contrat signé électroniquement");
    expect(auditLabel("autre.action")).toBe("autre.action");
  });

  it("distingue cabinet, client et système sans nommer personne", () => {
    expect(auditActor("cabinet", "12345678-aaaa-bbbb-cccc-000000000000")).toBe("Cabinet · 12345678");
    expect(auditActor("client", "abcdef01-aaaa-bbbb-cccc-000000000000")).toBe("Client · abcdef01");
    expect(auditActor("système", null)).toBe("Système");
  });
});
