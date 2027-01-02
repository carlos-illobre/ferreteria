// RF-LP-11 RF-AN-03, ADR-0067 §1: the rows that are no products: groups, a brand written once, and the ones it skips or can not read.
import { describe, expect, it } from "vitest";
import { head, recipeWith, run } from "./recipeFixtures";

describe("the rows that are no products (ADR-0067 §1)", () => {
  it("RF-LP-11: a group gives its brand to the ones below; side by side, to all", () => {
    const brand = { column: { place: 1 }, remove: "- {*}" };
    const groups = [{ when: { onlyFilled: [{ place: 1 }] }, allSides: true, set: { brand } }];
    const recipe = recipeWith({ sideBySide: true, groups, fields: { brand: { group: "brand" } } });
    const sheet = [
      [...head, null, ...head],
      ["Acme - 10 %"],
      ["1", "A", 1, null, "2", "B", 2],
      ["Otra"],
      ["3", "C", 1],
    ];
    const { products } = run(recipe, sheet).list;
    expect(products.map(({ code, brand: of }) => [code, of])).toEqual([
      ["1", "Acme"],
      ["2", "Acme"],
      ["3", "Otra"],
    ]);
  });

  it("RF-LP-11: a new group clears the one under it; one over the first header counts too", () => {
    const groups = [
      { when: { row: { startsWith: "rubro" } }, set: { kind: { column: { place: 1 } } }, clears: ["line"] },
      { when: { row: { startsWith: "línea" } }, set: { line: { column: { place: 1 } } } },
    ];
    const fields = { quantityNote: { join: [{ group: "kind" }, { group: "line" }], separator: " / " } };
    const sheet = [
      ["Rubro 1"],
      ["Línea A"],
      head,
      ["1", "A", 1],
      ["Rubro 2"],
      ["2", "B", 1],
      head,
      ["3", "C", 1],
    ];
    const notes = (isAbove: boolean) =>
      run(recipeWith({ groups, groupsAbove: isAbove, fields }), sheet).list.products.map(
        (one) => one.quantityNote,
      );
    expect(notes(true)).toEqual(["Rubro 1 / Línea A", "Rubro 2", "Rubro 2"]);
    expect(notes(false)).toEqual([null, "Rubro 2", "Rubro 2"]);
  });

  it("RF-LP-11: a brand written only once goes down to the next one, never past its group", () => {
    const recipe = recipeWith({
      header: { titles: ["Marca", "Código"] },
      groups: [{ when: { onlyFilled: ["Detalle"] }, set: { x: "Detalle" } }],
      fields: { brand: { column: "Marca", fillDown: true } },
    });
    const sheet = [
      ["Marca", ...head],
      ["Acme", "1", "A", 1],
      [null, "2", "B", 1],
      [null, null, "GRUPO"],
      [null, "3", "C", 1],
    ];
    expect(run(recipe, sheet).list.products.map(({ brand }) => brand)).toEqual(["Acme", "Acme", null]);
  });

  it("RF-AN-03: the ones it says to skip are told apart from the ones it could not read", () => {
    const recipe = recipeWith({
      ignore: [{ row: { contains: "discontinuado" } }],
      products: { value: "Código", is: "filled" },
    });
    const sheet = [
      head,
      ["1", "A", "consultar"],
      ["2", "B discontinuado", 1],
      [null, "nota"],
      ["3", null, 1],
      ["4", "D", null],
    ];
    const { list, unread, skipped } = run(recipe, sheet);
    expect(list).toMatchObject({ products: [], unreadRows: 3 });
    expect(unread.map(({ row, reason }) => [row, reason])).toEqual([
      [2, "price: «consultar» no es un número"],
      [5, "name: está vacío"],
      [6, "price: está vacío"],
    ]);
    expect(skipped).toEqual([
      { sheet: "H1", row: 3, cells: ["2", "B discontinuado", "1"] },
      { sheet: "H1", row: 4, cells: ["nota"] },
    ]);
  });
});
