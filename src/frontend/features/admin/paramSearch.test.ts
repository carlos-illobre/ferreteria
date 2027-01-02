// CU-02: the search of Parámetros: what it looks at and what it leaves.
import { describe, expect, it } from "vitest";
import { paramGroups } from "@shared/admin/paramGroups";
import { otherWords, sectionIcons } from "./paramLooks";
import { blockIdOf, foundBlocks, isPublicDataFound, isShopHoursFound } from "./paramSearch";

const found = (query: string): string[] =>
  paramGroups.flatMap((group) => foundBlocks(group, query).map((block) => `${group.id}/${blockIdOf(block)}`));

describe("paramSearch", () => {
  it("CU-02: with nothing typed, or only spaces, every parameter stays", () => {
    const all = paramGroups.flatMap(({ blocks }) => blocks).length;
    expect(found("")).toHaveLength(all);
    expect(found("   ")).toHaveLength(all);
  });

  it.each([
    ["the name", "recargo", ["sales/pay"]],
    ["another word for it, in plural", "Intereses", ["sales/pay"]],
    ["a value of a set, without its accent", "debito", ["sales/pay"]],
    ["the plural of a word of its name", "recargos", ["sales/pay"]],
    ["capitals and accents that are not there", "RÉDONDEO", ["prices/round"]],
    ["VAT by its name", "iva", ["prices/vat"]],
    ["VAT by another word for it", "alicuota", ["prices/vat"]],
    ["VAT as a tax; the categories of costs are also of taxes", "impuesto", ["prices/vat", "exp/cats"]],
    ["the description", "fraccionado", ["sales/step"]],
    ["several words, in any order", "sueldos categorías", ["exp/cats"]],
    ["the start of a word, never its middle", "ia", ["buy/aiMax"]],
    ["something that is not there", "zapato", []],
  ])("CU-02: finds by %s", (_, query, expected) => expect(found(query)).toEqual(expected));

  it("CU-02: the name of a section leaves everything in it", () => {
    const stock = paramGroups.filter(({ id }) => id === "stock").flatMap(({ blocks }) => blocks);
    expect(found("stock")).toEqual(expect.arrayContaining(stock.map((block) => `stock/${blockIdOf(block)}`)));
  });

  it("RF-CF-16: «Datos públicos» is found by its name and by «correo»", () => {
    expect(["publicos", "correo", "mail"].map(isPublicDataFound)).toEqual([true, true, true]);
    expect(isPublicDataFound("recargo")).toBe(false);
  });

  it("RF-CF-04: a new section or parameter says its icon and its other words", () => {
    expect(Object.keys(sectionIcons)).toEqual([
      ...paramGroups.slice(0, -1).map(({ id }) => id),
      ...["hours", "processes", "public"],
    ]);
    const ids = paramGroups.flatMap(({ blocks }) => blocks.map(blockIdOf));
    expect(Object.keys(otherWords).sort()).toEqual([...ids, "hours", "public"].sort());
  });
});

it("RF-CF-04: the shop's hours are found as they are called", () => {
  expect([isShopHoursFound("horario"), isShopHoursFound("tornillo")]).toEqual([true, false]);
});
