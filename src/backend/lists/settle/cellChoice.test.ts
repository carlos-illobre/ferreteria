// RF-LP-21: the cell a person pointed at, in each row it is about: by its title, wherever the supplier moved it; a cell that is not that datum is no answer.
import { describe, expect, it } from "vitest";
import { inForceOfProducts, readAsking, rulingFor, type Cells } from "./askingFixtures";
import type { Product } from "./causeTypes";
import { titleOver, withCell } from "./cellChoice";
import type { Settling } from "./settling";

const product: Product = {
  ...{ code: "A1", name: "Pinza", brand: null, presentation: null, barcodes: [], unitsPerPack: null },
  ...{
    listPriceE4: 0,
    supplierPriceE4: null,
    vatRateE2: null,
    quantityNote: null,
    unit: null,
    offerPriceE4: null,
  },
  ...{ offerUntilDay: null, sheet: "Lista" },
  place: { row: 2, price: null, offer: null, columns: {}, far: {} },
};
const settling = (texts: Record<number, string>, rowIsSeen = true): Settling =>
  ({
    reading: {
      tables: [
        { sheet: { name: "Lista" }, at: 0, titles: new Map([[2, "Precio"]]) },
        { sheet: { name: "Lista" }, at: 9, titles: new Map([[2, "Otro"]]) },
      ],
    },
    seen: {
      rowAt: () => (rowIsSeen ? Object.keys(texts).map((column) => ({ column: Number(column) })) : null),
      textAt: ({ column }: { column: number }) => texts[column] ?? null,
      marksOf: () => new Set(),
    },
  }) as never;
const at = (title: string | null, column = 2) => ({ kind: "cell" as const, title, column });

describe("the cell a person pointed at (RF-LP-21)", () => {
  it("RF-LP-21: the last header over it says its title", () => {
    const over = (row: number): string | null => titleOver(settling({}), { tab: "Lista", row, column: 2 });
    expect([over(2), over(12), over(1)]).toEqual(["Precio", "Otro", null]);
  });

  it("RF-LP-21: nothing, a nought, a pack of a half or a datum that is no number are no answer", () => {
    const given = (texts: Record<number, string>, datum: "price" | "pack" | "note", seen = true) =>
      withCell(settling(texts, seen), product, { datum, choice: at("Precio") });
    expect(given({ 2: "10" }, "price")).toMatchObject({ listPriceE4: 100_000 });
    expect(given({ 2: "0" }, "price")).toBeNull();
    expect(given({ 2: "1,5" }, "pack")).toBeNull();
    expect(given({ 2: "10" }, "note")).toBeNull();
    expect(given({ 2: "10" }, "price", false)).toBeNull();
    expect(withCell(settling({}), product, { datum: "price", choice: at(null, 7) })).toBeNull();
    const nowhere = { ...product };
    delete nowhere.place;
    expect(withCell(settling({ 2: "10" }), nowhere, { datum: "price", choice: at("Precio") })).toBeNull();
  });
});

it("RF-LP-21: the very cell a price by the pack was read from is divided all the same", () => {
  const price = { cells: [{ tab: "Lista", row: 2, column: 2 }], scale: 0.1 };
  const byPack: Product = { ...product, place: { row: 2, price, offer: null, columns: {}, far: {} } };
  const choice = { datum: "price" as const, choice: at("Precio") };
  expect(withCell(settling({ 2: "500" }), byPack, choice)?.listPriceE4).toBe(500_000);
});

it("RF-LP-21: a datum that nobody is asked the cell of may only be left out: the product does not have it", () => {
  const rows: Cells = [
    ["Código", "Detalle", "Precio", "Sugerido"],
    ["A1", "Martillo", 100, "consultar"],
  ];
  const asking = { fields: { suggestedPrice: "Sugerido" }, inForce: inForceOfProducts([]) };
  const sheet = readAsking(rows, asking);
  expect(sheet.asked?.variants[0]?.question.options.map(({ text }) => text)).toEqual(["No tiene"]);
  const done = readAsking(rows, asking, [rulingFor(sheet, "No tiene")]);
  expect(done).toMatchObject({ state: "sure", products: [{ supplierPriceE4: null }] });
});
