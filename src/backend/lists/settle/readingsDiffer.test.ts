// RF-LP-21 ADR-0067 §5: the two readings of a sheet say another thing of a product: which datum, and the one a person says is right.
import { describe, expect, it } from "vitest";
import { inForceOfProducts, pricesOf, readAsking, talk, type Cells } from "./askingFixtures";
import type { ReadSheet } from "../apart/jobTypes";
import type { AskedCause } from "../question/askedCause";
import { isRemembered, type Product } from "./causeTypes";

const head = ["Código", "Detalle", "Precio", "Contado"];
const known = (rows: Cells, asking = {}): Product[] => readAsking(rows, asking).products;
const rows: Cells = [
  head,
  ["A1", "Martillo", 100, 90],
  ["A2", "Pinza", 200, 180],
  ["A3", "Sierra", 300, 270],
];
const both = { fields: { suggestedPrice: "Contado" } };
const before = inForceOfProducts(known(rows, both));
const howMuch = "¿Cuánto cuesta este producto según la planilla?";

const textsOf = ({ asked }: ReadSheet): string[] =>
  (asked as AskedCause).variants.flatMap(({ question }) => question.options.map(({ text }) => text));

describe("two readings that differ (RF-LP-21)", () => {
  const second = { price: "Contado" };

  it("RF-LP-21: the price asks how much it costs, whichever of the two is right", () => {
    const asking = { inForce: before, second };
    expect(readAsking(rows, asking)).toMatchObject({
      differenceCount: 3,
      causeKinds: ["columns", "difference"],
    });
    const { sheet } = talk(rows, asking, ["ninguna"]);
    expect(sheet.asked?.variants[0]?.question).toMatchObject({
      ask: howMuch,
      solves: 3,
      hasAnotherProduct: true,
    });
    expect(pricesOf(talk(rows, asking, ["ninguna", "Contado", "Contado"]).sheet)).toEqual({
      A1: 90,
      A2: 180,
      A3: 270,
    });
  });

  const withData = ["Código", "Detalle", "Precio", "IVA", "Bulto", "Oferta", "Unidad", "Nota", "Hasta"];
  const list: Cells = [withData, ["A1", "Martillo", 100, 21, 12, 80, "m", "x 10 un. $ 70", "31/01/2027"]];
  const offer = { price: "Oferta", until: "Hasta" };
  const all = { vatRate: "IVA", unitsPerPack: "Bulto", unit: "Unidad", quantityNote: "Nota", offer };
  const inForce = inForceOfProducts(known(list, { fields: all }));

  it.each([
    { left: { vatRate: undefined }, datum: "vatRateE2", texts: ["21 %", "No lo dice"] },
    {
      left: { unitsPerPack: undefined },
      datum: "unitsPerPack",
      texts: ["12 unidades", "No dice cuántas trae"],
    },
    { left: { unit: undefined }, datum: "unit", texts: ["Por m", "Por unidad"] },
    { left: { quantityNote: undefined }, datum: "quantityNote", texts: ["x 10 un. $ 70", "Sin descuento"] },
    { left: { offer: undefined }, datum: "offerPriceE4", texts: ["$ 80,00, hasta el 31/01", "Sin oferta"] },
    {
      left: { offer: { price: "Oferta" } },
      datum: "offerUntilDay",
      texts: ["$ 80,00, hasta el 31/01", "$ 80,00, sin fecha"],
    },
  ] as const)(
    "RF-LP-21: $datum: whichever reading has it, each answer is that reading's",
    ({ left, datum, texts }) => {
      const less = { ...all, ...left } as Partial<typeof all>;
      const asking = { fields: all, second: less, inForce };
      expect(textsOf(readAsking(list, asking))).toEqual(texts);
      expect(talk(list, asking, [texts[0]]).sheet.products[0]?.[datum]).not.toBeNull();
      expect(talk(list, asking, [texts[1]]).sheet.products[0]?.[datum]).toBeNull();
      // The other way round: the first one says it does not read that column.
      const other = { fields: less, second: all, inForce };
      expect(talk(list, other, ["ninguna", texts[0]]).sheet.products[0]?.[datum]).not.toBeNull();
    },
  );

  it("RF-LP-21: a difference a person settled is a difference again in the next sheet: nothing of it is remembered", () => {
    const asking = { inForce: before, second };
    const { sheet, rulings } = talk(rows, asking, ["ninguna", "Contado", "Contado"]);
    expect(sheet.state).toBe("sure");
    const kept = rulings.filter(isRemembered);
    expect(kept.map(({ kind }) => kind)).toEqual(["columns"]);
    const next = rows.map((row, at) =>
      at ? [row[0], row[1], Number(row[2]) + 1, Number(row[3]) + 1] : row,
    ) as Cells;
    // Not even by whoever kept it: those rows were never seen.
    for (const said of [kept, rulings])
      expect(readAsking(next, asking, said)).toMatchObject({
        state: "asks",
        causeKinds: ["difference"],
        differenceCount: 3,
      });
  });

  it("RF-LP-21: two readings of columns without a title differ all the same", () => {
    const nameless: Cells = [
      ["Código", "Detalle", "Precio"],
      ["A1", "Martillo", 100, 12, 6],
    ];
    const pack = (place: number) => ({ unitsPerPack: { column: { place } } });
    const sheet = readAsking(nameless, { fields: pack(4), second: pack(5), inForce: inForceOfProducts([]) });
    expect(sheet.causeKinds).toEqual(["columns", "difference"]);
  });

  it("RF-LP-21: a product only one of the two found: it is one and costs that, or it is none", () => {
    const ofFirst = { Lista: [...rows, ["B1", "Taladro", 50, 45]] as Cells };
    const skipping = recipeSkipping("B1");
    const asking = { ...both, inForce: before, more: skipping };
    const { asked } = readAsking(ofFirst, asking);
    expect(asked?.variants[0]?.question.options.map(({ text }) => text)).toEqual([
      "Es un producto y cuesta $ 50,00",
      "No es un producto",
    ]);
    expect(pricesOf(talk(ofFirst, asking, ["Es un producto"]).sheet)["B1"]).toBe(50);
    expect(pricesOf(talk(ofFirst, asking, ["No es un producto"]).sheet)["B1"]).toBeUndefined();
    // Only the second one: the first skipped its row.
    const ofSecond = { ...asking, more: recipeSkipping("B1", true) };
    const found = talk(ofFirst, ofSecond, ["Sí, son productos"]);
    expect(found.asks).toEqual(["¿Estas filas son productos?"]);
    expect(found.sheet.state).toBe("redo");
    const theirs = talk(ofFirst, ofSecond, ["títulos o notas", "Es un producto"]);
    expect(pricesOf(theirs.sheet)["B1"]).toBe(50);
  });
});

// The same recipe twice, one of which skips the rows with that code.
const recipeSkipping = (code: string, isFirst = false) => {
  const whole = {
    ...{ version: 1 as const, supplier: "Ejemplo", isWithVat: false },
    blocks: [
      {
        header: { titles: ["Código", "Detalle"] },
        fields: { code: "Código", name: "Detalle", price: "Precio", suggestedPrice: "Contado" },
      },
    ],
  };
  const less = {
    ...whole,
    blocks: whole.blocks.map((block) => ({
      ...block,
      ignore: [{ value: "Código", text: code }],
    })),
  };
  const [recipe, second] = isFirst ? [less, whole] : [whole, less];
  return { recipes: [{ id: "r", formatId: "ejemplo", rulings: [], recipe, second }] } as never;
};
