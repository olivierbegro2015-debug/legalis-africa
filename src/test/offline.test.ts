import { describe, expect, it } from "vitest";
import { offlineRefused } from "@/lib/offline";

describe("mode hors connexion", () => {
  it("s’active sur le site publié et son domaine", () => {
    expect(offlineRefused("legalisafrica1.com", "", false, true)).toBe(false);
    expect(offlineRefused("www.legalisafrica1.com", "", false, true)).toBe(false);
    expect(offlineRefused("new-home-for-apps.lovable.app", "", false, true)).toBe(false);
  });

  it("reste éteint en développement, dans les aperçus, dans un cadre et sur demande", () => {
    expect(offlineRefused("legalisafrica1.com", "", false, false)).toBe(true);
    expect(offlineRefused("id-preview--6b5abf61-9b04-4953-8a7b-bcbbed1b8415.lovable.app", "", false, true)).toBe(true);
    expect(offlineRefused("preview-2--new-home-for-apps.lovable.app", "", false, true)).toBe(true);
    expect(offlineRefused("project--6b5abf61-9b04-4953-8a7b-bcbbed1b8415-dev.lovable.app", "", false, true)).toBe(true);
    expect(offlineRefused("abc.lovableproject.com", "", false, true)).toBe(true);
    expect(offlineRefused("legalisafrica1.com", "", true, true)).toBe(true);
    expect(offlineRefused("legalisafrica1.com", "?sw=off", false, true)).toBe(true);
  });
});
