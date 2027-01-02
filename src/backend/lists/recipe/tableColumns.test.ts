// RF-LP-20, ADR-0067 §5: a column nobody knew is found wherever its table has it: in the trial, a new size lost 38 products in
// silence.
import { describe, expect, it } from "vitest";
import { recipeWith, head } from "./recipeFixtures";
import { isOfFormat, newColumns, tableColumns } from "./tableColumns";

const sizes = (...names: string[]) => [
  {
    name: "Lista",
    rows: [
      ["Código", "Detalle", ...names],
      [null, null, ...names.map(() => "Precio")],
      ["1", "A", 3],
    ],
  },
];

describe("the columns of a sheet (ADR-0067 §5)", () => {
  it("RF-LP-20: a new size is a new column", () => {
    const recipe = recipeWith({ header: { titles: ["Código", "1 L"], rows: 2 } });
    const known = tableColumns(recipe, sizes("1 L", "1/4 L"));
    expect(known).toEqual(["Código", "Detalle", "1 L", "1/4 L", "Precio"]);
    expect(newColumns(tableColumns(recipe, sizes("1 L", "1/4 L", "1/2 L")), known)).toEqual(["1/2 L"]);
  });

  it("RF-LP-20: the same title with another month or another day is no new column", () => {
    expect(
      newColumns(["PRECIO septiembre 2026", "Vigente 1/9/2026"], ["Precio agosto 2026", "Vigente 14-8-26"]),
    ).toEqual([]);
  });

  it("ADR-0067 §4: a sheet is of the format when it has every table that is not optional", () => {
    const lookup = { header: { titles: ["Art"] }, key: "Art", values: { v: "Art" } };
    const book = [{ name: "Lista", rows: [head] }];
    expect(isOfFormat(recipeWith({}, { lookups: { offers: { ...lookup, optional: true } } }), book)).toBe(
      true,
    );
    expect(isOfFormat(recipeWith({}, { lookups: { offers: lookup } }), book)).toBe(false);
  });
});
