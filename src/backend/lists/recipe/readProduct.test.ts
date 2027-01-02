// RF-LP-11 RF-LP-13 RF-LP-16, ADR-0067 §1: each datum of a product, from wherever the list has it.
import { describe, expect, it } from "vitest";
import { first, head, recipeWith, run, type Rows } from "./recipeFixtures";
import type { RecipeFields } from "./recipeTypes";

const extra = ["U", "Otro"];
// The product of one row with two more columns, «U» and «Otro».
const read = (fields: Partial<RecipeFields>, row: Rows[number], notes: Rows = []) =>
  first(recipeWith({ fields }), [...notes, [...head, ...extra], row]);
const reasonOf = (fields: Partial<RecipeFields>, row: Rows[number]): string | undefined =>
  run(recipeWith({ fields }), [[...head, ...extra], row]).unread[0]?.reason;

describe("the price (RF-LP-11, RF-LP-12)", () => {
  it("RF-LP-11: of each unit, when the list gives it by the hundred or by the pack", () => {
    const per = { column: "U", map: { Ciento: 100 }, onlyMapped: true } as const;
    expect(read({ price: { from: "Precio", per } }, ["1", "A", 500, "CIENTO"]).listPriceE4).toBe(50_000);
    expect(read({ price: { from: "Precio", per } }, ["1", "A", 500, "c/u"]).listPriceE4).toBe(5_000_000);
    const byPack = { unitsPerPack: "U", price: { from: "Precio", perPack: true } };
    expect(read(byPack, ["1", "A", 500, 10])).toMatchObject({ listPriceE4: 500_000, unitsPerPack: 10 });
    // The price of a pack of «varios» says nothing of each one.
    expect(reasonOf(byPack, ["1", "A", 500, "varios"])).toBe(
      "price: es por bulto y la fila no dice cuántas unidades trae",
    );
  });

  it("RF-LP-12: in dollars only with the rate the sheet gives", () => {
    const rates = { USD: { find: { pattern: "dólar {x:number}" } } };
    expect(read({ currency: { rates } }, ["1", "A", "US$ 2,5"], [["Dólar 1000"]]).listPriceE4).toBe(
      25_000_000,
    );
    const byColumn = { currency: { from: "U", rates } };
    expect(read(byColumn, ["1", "A", 2, "USD"], [[7, "Dólar 1000"]]).listPriceE4).toBe(20_000_000);
    expect(reasonOf(byColumn, ["1", "A", 2, "USD"])).toBe(
      "price: está en USD y la planilla no da la cotización",
    );
    expect(reasonOf({}, ["1", "A", "EUR 2"])).toBe("price: está en EUR y la planilla no da la cotización");
    expect(reasonOf(byColumn, ["1", "A", 2, "soles"])).toBe("currency: no se conoce «soles»");
  });

  it("RF-AN-03: a doubtful one is not read", () => {
    expect(reasonOf({}, ["1", "A", -5])).toBe("price: es negativo");
    expect(reasonOf({ price: { from: "Precio", per: "U" } }, ["1", "A", 5, "docena"])).toBe(
      "price: «docena» no es una cantidad",
    );
    expect(reasonOf({ vatRate: "U" }, ["1", "A", 5, "exento"])).toBe("vatRate: «exento» no es un número");
    expect(reasonOf({}, [null, "A", 5])).toBe("code: está vacío");
  });

  it("RF-LP-05: what the recipe needs and the row lacks leaves it unread", () => {
    const recipe = recipeWith({ required: ["vatRateE2"], fields: { vatRate: "U" } });
    const { unread, list } = run(recipe, [
      [...head, "U"],
      ["1", "A", 5],
      ["2", "B", 5, 0.21],
    ]);
    expect(unread[0]?.reason).toBe("vatRateE2: está vacío y la receta lo pide");
    expect(list.products).toMatchObject([{ code: "2", vatRateE2: 2100 }]);
  });
});
