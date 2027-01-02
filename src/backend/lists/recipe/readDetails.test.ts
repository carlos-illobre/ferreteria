// RF-LP-11 RF-LP-13 RF-LP-16, ADR-0067 §1: what a product has besides its price: notes, offers, barcodes, unit.
import { describe, expect, it } from "vitest";
import { first, head, recipeWith, run, type Rows } from "./recipeFixtures";
import type { RecipeFields } from "./recipeTypes";

const extra = ["U", "Otro"];
// The product of one row with two more columns, «U» and «Otro».
const read = (fields: Partial<RecipeFields>, row: Rows[number], notes: Rows = []) =>
  first(recipeWith({ fields }), [...notes, [...head, ...extra], row]);

describe("the other data (RF-LP-11, RF-LP-13, RF-LP-16)", () => {
  it("RF-LP-13: a quantity discount taken out of the name, or put together from columns", () => {
    const fields = {
      name: { column: "Detalle", remove: "(x {*})" },
      quantityNote: { column: "Detalle", extract: "(x {*})", trim: "()" },
    };
    expect(read(fields, ["1", "Broca (x 10 u. 5%)", 1])).toMatchObject({
      name: "Broca",
      quantityNote: "x 10 u. 5%",
    });
    expect(read(fields, ["1", "Broca", 1])).toMatchObject({ name: "Broca", quantityNote: null });
    const template = { text: "x {u}: {p:money}", with: { u: "U", p: "Otro" } };
    const note = (row: Rows[number], when?: object) =>
      read({ quantityNote: { template: { ...template, ...(when ? { when } : {}) } } }, row).quantityNote;
    expect(note(["1", "A", 2000, 1.5, 1500.5])).toBe("x 1,5: 1.500,50");
    expect(note(["1", "A", 2000, 6, "no"])).toBeNull();
    expect(note(["1", "A", 2000, null, 3])).toBeNull();
    expect(note(["1", "A", 2000, 6, 3000], { value: "Otro", lessThan: "Precio" })).toBeNull();
  });

  it("RF-LP-16: an offer of another sheet, by the product's code", () => {
    const of = (value: string) => ({ lookup: "offers", value });
    const offer = { price: { from: of("price") }, until: of("until") };
    const lookups = {
      offers: {
        header: { titles: ["Art", "Promo"] },
        ignore: [{ row: "fin" }],
        key: "Art",
        values: { price: { column: "Promo", extract: "$ {p:number}" }, until: "Hasta" },
      },
    };
    const offers = [["Art", "Promo", "Hasta"], ["A1", "desde $ 8,50", "1/9/2026"], [null, "nota"], ["Fin"]];
    const products = run(
      recipeWith({ fields: { offer } }, { lookups }),
      [head, ["a1", "A", 10], ["a2", "B", 10]],
      offers,
    );
    expect(products.list.products).toMatchObject([
      { offerPriceE4: 85_000, offerUntilDay: "2026-09-01" },
      { offerPriceE4: null, offerUntilDay: null },
    ]);
  });

  it("RF-LP-16: an offer only when the recipe's condition holds", () => {
    const offer = { price: "Otro", when: { value: "U", text: { contains: "oferta" } } } as const;
    expect(read({ offer }, ["1", "A", 10, "En OFERTA", 8])).toMatchObject({
      offerPriceE4: 80_000,
      offerUntilDay: null,
    });
    expect(read({ offer }, ["1", "A", 10, null, 8]).offerPriceE4).toBeNull();
  });

  it("RF-LP-11: barcodes, unit, brand by sheet, suggested price and a group's table", () => {
    const fields = {
      barcodes: ["U"],
      unit: "Otro",
      brand: { sheetName: true as const },
      suggestedPrice: "Precio",
    };
    const product = read(fields, ["1", "A", 3, "7790000000001 / 7790000000002", "Mts"]);
    expect(product).toMatchObject({ brand: "H1", unit: "m", supplierPriceE4: 30_000, sheet: "H1" });
    expect(product.barcodes).toEqual(["7790000000001", "7790000000002"]);
    expect(read(fields, ["1", "A", 3, "pedir"]).barcodes).toEqual(["pedir"]);
    expect(read(fields, ["1", "A", 3]).barcodes).toEqual([]);
    const lookups = {
      lines: { header: { titles: ["Línea", "Nombre"] }, key: "Línea", values: { name: "Nombre" } },
    };
    const byLine = { brand: { lookup: "lines", by: "U", value: "name" } };
    expect(
      first(
        recipeWith({ fields: byLine }, { lookups }),
        [
          [...head, "U"],
          ["1", "A", 3, "L1"],
        ],
        [
          ["Línea", "Nombre"],
          ["l1", "Acme"],
        ],
      ).brand,
    ).toBe("Acme");
  });
});
