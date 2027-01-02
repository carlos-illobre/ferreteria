// ADR-0067 §1: where a datum may come from and every condition of a recipe.
import { describe, expect, it } from "vitest";
import { first, head, recipeWith, type Rows } from "./recipeFixtures";
import type { RecipeFields, Source } from "./recipeTypes";

const extra = ["U", "Otro"];
// The product of one row with two more columns, «U» and «Otro».
const read = (fields: Partial<RecipeFields>, row: Rows[number], notes: Rows = []) =>
  first(recipeWith({ fields }), [...notes, [...head, ...extra], row]);

describe("the sources and the conditions (ADR-0067 §1)", () => {
  it("ADR-0067 §1: the first datum there is, a column that may be missing, and a pack from two prices", () => {
    const presentation = { firstOf: [{ column: "Envase", optional: true }, "U", "Otro"] };
    expect(read({ presentation }, ["1", "A", 3, null, "Caja"]).presentation).toBe("Caja");
    expect(read({ presentation }, ["1", "A", 3]).presentation).toBeNull();
    const unitsPerPack = { packFromPrices: { pack: "Otro", unit: "Precio" } };
    expect(read({ unitsPerPack }, ["1", "A", 3, null, 36]).unitsPerPack).toBe(12);
    expect(read({ unitsPerPack }, ["1", "A", 3, null, "no"]).unitsPerPack).toBeNull();
  });

  it("ADR-0067 §1: a note of another sheet; two gaps together; a number looked at as a text", () => {
    const quantityNote = { find: { pattern: "pago {a:word} {b:integer}", sheet: "H2", take: ["b", "a"] } };
    const sheets: Rows[] = [[head, ["1", "A", 3]], [[1, "Por pago contado 5 %"]]];
    expect(first(recipeWith({ fields: { quantityNote } }), ...sheets).quantityNote).toBe("5 contado");
    const none = { find: { pattern: "sin nada" } };
    expect(read({ quantityNote: none }, ["1", "A", 3]).quantityNote).toBeNull();
    const code = { column: "U", extract: "{a:number}" };
    expect(read({ code }, [null, "A", 3, 12.5]).code).toBe("12,5");
    const unitsPerPack: Source = {
      column: "U",
      extract: "{a:integer} x {b:integer}",
      take: ["a", "b"],
      combine: "multiply",
    };
    expect(read({ unitsPerPack }, ["1", "A", 3, "3 x 4"]).unitsPerPack).toBe(12);
    expect(read({ brand: { column: "U", trim: "-" } }, ["1", "A", 3, "---"]).brand).toBeNull();
  });

  it("ADR-0067 §1: every condition", () => {
    const note = (when: object, row: Rows[number]) =>
      read({ quantityNote: { template: { text: "sí", with: { c: "Código" }, when } } }, row).quantityNote;
    const row = ["1", "A", 3, "doce", 12];
    const holding = [
      {
        all: [
          { value: "U", is: "text" },
          { value: "Otro", is: "number" },
        ],
      },
      { any: [{ sheet: "otra" }, { value: "Otro", greaterThan: "Precio" }] },
      { not: { value: "U", is: "empty" } },
      { value: "U", text: { pattern: "doc{*}" } },
      { row: { endsWith: "12" } },
    ];
    for (const when of holding) expect(note(when, row)).toBe("sí");
    for (const when of holding) expect(note({ not: when }, row)).toBeNull();
    expect(note({ value: "U", lessThan: "Precio" }, row)).toBeNull();
    expect(note({ value: "Detalle", text: "x" }, row)).toBeNull();
  });
});
