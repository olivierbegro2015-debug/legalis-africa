import { describe, expect, it } from "vitest";
import { isRepeatedRequest } from "@/lib/mission-rules";

const sent = { service_slug: "consultation-juridique", title: "Revue de bail", company: "Exemple SARL", description: "Relecture d’un bail commercial." };
const now = new Date("2026-12-07T12:00:00Z");
const saved = (minutesAgo: number, more: Partial<typeof sent & { status: string }> = {}) => ({
  ...sent,
  status: "à qualifier",
  created_at: new Date(now.getTime() - minutesAgo * 60_000).toISOString(),
  ...more,
});

describe("demande envoyée deux fois", () => {
  it("la même demande renvoyée dans les 10 minutes n’en crée pas une seconde", () => {
    expect(isRepeatedRequest(sent, saved(2), now)).toBe(true);
    expect(isRepeatedRequest({ ...sent, title: " Revue de bail " }, saved(9), now)).toBe(true);
  });
  it("après 10 minutes, c’est une nouvelle demande", () => {
    expect(isRepeatedRequest(sent, saved(10), now)).toBe(false);
  });
  it("un texte différent ou une demande déjà prise en charge n’est pas un doublon", () => {
    expect(isRepeatedRequest(sent, saved(1, { description: "Autre besoin, autre dossier." }), now)).toBe(false);
    expect(isRepeatedRequest(sent, saved(1, { status: "annulé" }), now)).toBe(false);
  });
});
