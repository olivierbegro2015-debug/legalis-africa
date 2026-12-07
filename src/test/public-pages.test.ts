import { describe, expect, it } from "vitest";
import { isIndexable, publicAddress, publicPaths } from "@/lib/public-pages";
import { RETURN_PATHS } from "@/lib/auth-return";

describe("pages proposées aux moteurs de recherche", () => {
  it("les pages publiques et les fiches de service sont indexables", () => {
    expect(isIndexable("/")).toBe(true);
    expect(isIndexable("/offres")).toBe(true);
    expect(isIndexable("/expertises")).toBe(true);
    expect(isIndexable("/services/consultation-juridique")).toBe(true);
  });
  it("la connexion, les espaces privés et les adresses inconnues ne le sont pas", () => {
    for (const path of ["/auth", "/reset-password", "/assistant", "/page-inexistante", "/services/inconnu"])
      expect(isIndexable(path)).toBe(false);
    for (const path of RETURN_PATHS.filter((p) => p !== "/contact")) expect(isIndexable(path)).toBe(false);
  });
  it("aucune page privée ne figure dans le plan du site", () => {
    const paths = publicPaths();
    for (const path of RETURN_PATHS.filter((p) => p !== "/contact")) expect(paths).not.toContain(path);
  });
  it("l’adresse de référence est toujours sur le domaine du cabinet", () => {
    expect(publicAddress("/offres", "fr")).toBe("https://legalisafrica1.com/offres");
    expect(publicAddress("/offres/", "en")).toBe("https://legalisafrica1.com/offres?lang=en");
    expect(publicAddress("/", "fr")).toBe("https://legalisafrica1.com/");
  });
});
