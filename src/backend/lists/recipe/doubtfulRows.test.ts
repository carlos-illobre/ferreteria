// RF-LP-21 ADR-0067 §1 §5: what the engine does not take for granted: a pack, a date or a table consulted that say two things, a heading with a price,
// and a number alone in its row.
import { describe, expect, it } from "vitest";
import { first, head, recipeWith, run, type Rows } from "./recipeFixtures";
import { looksPriced } from "./looksPriced";

const reasonsOf = (...given: Parameters<typeof run>): string[] =>
  run(...given).unread.map(({ reason }) => reason);

describe("what the engine does not take for granted (RF-LP-21)", () => {
  it("RF-LP-11: a pack of none is no pack; the unit does not count when the recipe says for how many the price is", () => {
    const withUnit = [
      [...head, "Bulto", "UM"],
      ["1", "A", 100, 0, "CIENTO"],
    ] as Rows;
    const price = { from: "Precio", per: { column: "UM", map: { CIENTO: 100 } } };
    const found = first(recipeWith({ fields: { price, unitsPerPack: "Bulto", unit: "UM" } }), withUnit);
    expect(found).toMatchObject({ unitsPerPack: null, listPriceE4: 10_000, unit: null });
  });

  it("RF-LP-05: a VAT the recipe says how to read", () => {
    const sheet = [
      [...head, "IVA"],
      ["1", "A", 100, 0.21],
    ] as Rows;
    const fields = { vatRate: { from: "IVA", as: "fraction" as const } };
    expect(first(recipeWith({ fields }), sheet).vatRateE2).toBe(2100);
  });

  it("RF-LP-16: an offer whose last day is no date is not read: it would never end", () => {
    const sheet = [
      [...head, "Oferta", "Hasta"],
      ["1", "A", 100, 80, "pronto"],
    ] as Rows;
    const fields = { offer: { price: "Oferta", until: "Hasta" } };
    expect(reasonsOf(recipeWith({ fields }), sheet)).toEqual(["offer: «pronto» no es una fecha"]);
  });

  it("RF-LP-12: a price of the recipe itself has no column to prove how it writes its decimals; one of two cells, neither", () => {
    const sheet = [
      [...head, "Centavos"],
      ["1", "A", "10", "50"],
    ] as Rows;
    const fixed = recipeWith({ fields: { price: { from: { constant: "1,50" } } } }, { decimal: "," });
    expect(first(fixed, sheet).listPriceE4).toBe(15_000);
    const joined = { from: { join: ["Precio", "Centavos"], separator: "," } };
    const mixed = [
      [...head, "Centavos"],
      ...Array.from({ length: 4 }, (_, at) => [String(at), "A", "1,5", "1.5"]),
      ["9", "A", "10", "50"],
    ] as Rows;
    expect(run(recipeWith({ fields: { price: joined } }), mixed).list.products.at(-1)?.listPriceE4).toBe(
      105_000,
    );
  });

  it("RF-LP-16 RF-LP-21: the same code twice in the offers: once if it says the same; if not, its row is left, and asked about", () => {
    const lookups = {
      offers: { header: { titles: ["Código", "Oferta"] }, key: "Código", values: { price: "Oferta" } },
    };
    const offer = { price: { from: { lookup: "offers", value: "price" } } };
    const list = [head, ["A1", "Martillo", 100]] as Rows;
    const offers = (second: number): Rows => [
      ["Código", "Oferta"],
      ["A1", 80],
      ["A1", second],
    ];
    const recipe = recipeWith({ sheets: { only: "H1" }, fields: { offer } }, { lookups });
    expect(run(recipe, list, offers(80)).left).toEqual([]);
    expect(run(recipe, list, offers(70)).left).toMatchObject([{ sheet: "H2", row: 3, why: "outside" }]);
  });

  it("RF-LP-21: a heading that has a price may be a product: it is left, not read; the heading of a table consulted has none", () => {
    const groups = [{ when: { value: "Código", is: "empty" as const }, set: { brand: "Detalle" } }];
    const recipe = recipeWith({ groups, fields: { price: { from: "Precio" } } });
    const sheet = [head, [null, "Acme"], ["1", "A", 1], [null, "Otra", 50]] as Rows;
    expect(run(recipe, sheet).left).toMatchObject([{ row: 4, cells: ["Otra", "50"] }]);
    const offers = {
      header: { titles: ["Clave", "Oferta"] },
      groups,
      key: "Clave",
      values: { price: "Oferta" },
    };
    const consulted = recipeWith(
      { sheets: { only: "H1" } },
      {
        lookups: {
          offers: { ...offers, groups: [{ when: { onlyFilled: ["Clave"] }, set: { kind: "Clave" } }] },
        },
      },
    );
    // Its row 3 is an offer of no product: that one is.
    const { left } = run(consulted, [head, ["1", "A", 1]], [["Clave", "Oferta"], ["Rubro"], ["1", 2]]);
    expect(left.map(({ row }) => row)).toEqual([3]);
  });

  it("RF-LP-21: a number alone in its row: with cents or in the thousands it may be a price; a page's number is not", () => {
    expect([[50.25], [12_000], ["$ 50"]].map(looksPriced)).toEqual([true, true, true]);
    expect([[3], [2026], ["texto"], []].map(looksPriced)).toEqual([false, false, false, false]);
  });
});
