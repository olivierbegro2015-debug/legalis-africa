import { describe, expect, it } from "vitest";
import { emailLink, returnPath, returnSearch } from "@/lib/auth-return";

describe("retour après connexion", () => {
  it("le lien d’un e-mail passe par la connexion du site publié puis ouvre la page privée", () => {
    expect(emailLink("/espace-partenaire")).toBe(
      "https://new-home-for-apps.lovable.app/auth?retour=%2Fespace-partenaire",
    );
  });
  it("accepte une page privée connue", () => {
    expect(returnPath("/espace-partenaire")).toBe("/espace-partenaire");
  });
  it("refuse une adresse extérieure ou inconnue", () => {
    expect(returnPath("https://exemple.org")).toBeNull();
    expect(returnPath("//exemple.org")).toBeNull();
    expect(returnPath("/inconnue")).toBeNull();
    expect(returnPath(undefined)).toBeNull();
  });
  it("une page privée ouverte sans être connecté est retenue pour l’après-connexion", () => {
    expect(returnSearch("/espace-partenaire")).toEqual({ retour: "/espace-partenaire" });
    expect(returnSearch("/inconnue")).toEqual({});
  });
});
