import { describe, expect, it } from "vitest";
import { activeCompanyName, exactPattern, forCompany } from "@/lib/companies";

const list = { companies: [{ id: "a", name: "Alpha SARL" }, { id: "b", name: "Beta SA" }], activeId: "b" };
const rows = [{ company: "Alpha SARL" }, { company: " beta sa " }, { company: "" }, { company: null }];

describe("plusieurs entreprises par compte", () => {
  it("nomme l'entreprise active, ou aucune quand toutes sont affichées", () => {
    expect(activeCompanyName(list)).toBe("Beta SA");
    expect(activeCompanyName({ ...list, activeId: null })).toBe("");
    expect(activeCompanyName({ ...list, activeId: "inconnue" })).toBe("");
  });

  it("ne garde que l'entreprise active, sans masquer les éléments sans entreprise", () => {
    expect(forCompany(rows, "Beta SA")).toEqual([{ company: " beta sa " }, { company: "" }, { company: null }]);
  });

  it("affiche tout quand aucune entreprise n'est active", () => {
    expect(forCompany(rows, "")).toEqual(rows);
  });

  it("compare un nom exactement, sans caractère joker", () => {
    expect(exactPattern(" 100%_Net ")).toBe("100\\%\\_Net");
  });
});
