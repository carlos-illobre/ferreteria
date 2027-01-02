// ADR-0025 §3, RF-LP-02: the names of the file and of the sheets in a parser's issue keep the words of the list and
// the sheet, and nothing that may name someone or break the issue. Every name here is invented.
import { describe, expect, it } from "vitest";
import { sampleInventor } from "@backend/app/sampleInventor";
import { sampleName } from "./sampleName";

const namesOf = (names: string[]): string[] => {
  const inventor = sampleInventor(() => 0);
  return names.map((name) => sampleName(name, inventor));
};

describe("the names in a parser's sample (ADR-0025 §3)", () => {
  it("RF-LP-02: the words of the list, the sheet and the dates stay; any other word is invented, the same each time", () => {
    expect(
      namesOf(["Ofertas vigentes", "Hoja1", "Juan Pérez", "Lista JUAN", "lista_precios_dic_14-08-2026.XLSX"]),
    ).toEqual([
      "Ofertas vigentes",
      "Hoja1",
      "Texto 1 Texto 2",
      "Lista TEXTO 1",
      "lista_precios_dic_14-08-2026.xlsx",
    ]);
  });

  it("RF-LP-02: phones change, and only letters, digits, spaces and «._()-» stay, at most 100 of them", () => {
    expect(namesOf(["Lista 11-5555-0000 `x` <b>.csv"])).toEqual(["Lista 20-0000-1111 texto 1 texto 2.csv"]);
    expect(namesOf(["Lista a#b*c", `${"Lista ".repeat(30)}.xls`])).toEqual([
      "Lista texto 1",
      `${"Lista ".repeat(30).slice(0, 100)}.xls`,
    ]);
  });
});
