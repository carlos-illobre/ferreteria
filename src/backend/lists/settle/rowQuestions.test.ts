// RF-LP-21 ADR-0067 §5: each doubt over some rows as a question: what it asks, its options, and what each answer does to the product. An answer picks
// a cell of the row, one of the two readings, or leaves the product with its price of before.
import { describe, expect, it } from "vitest";
import { inForceOfProducts, pricesOf, readAsking, rulingFor, talk, type Cells } from "./askingFixtures";
import type { Product } from "./causeTypes";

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

describe("a price that can not be read (RF-LP-21)", () => {
  const broken: Cells = [head, ["A1", "Martillo", "consultar", 90], ...rows.slice(2)];

  it("RF-LP-21: it asks how much it costs, over its row and with the values that are in it; a cell is taken as it is", () => {
    const sheet = readAsking(broken, { ...both, inForce: before });
    expect(sheet.state).toBe("asks");
    expect(sheet.asked?.variants[0]?.question).toMatchObject({
      ...{ ask: howMuch, product: { name: "Martillo", note: "Código A1 · fila 2" }, canPoint: true },
      options: [{ id: "cell-3", text: "$ 90", note: "Columna «Contado»", isMoney: true }],
      piece: { tab: "Lista", head: 1, onRow: 2, marked: [3] },
      other: { label: "Ninguno de estos" },
    });
    const { sheet: done } = talk(broken, { ...both, inForce: before }, ["Contado"]);
    expect(done.state).toBe("sure");
    expect(pricesOf(done)).toEqual({ A1: 90, A2: 200, A3: 300 });
  });

  it("RF-LP-21: «Ninguno de estos» leaves it with its price of before; a new one, out of the list", () => {
    const { sheet } = talk(broken, { ...both, inForce: before }, ["leave"]);
    expect(sheet).toMatchObject({ state: "sure", kept: ["A1"], gone: [] });
    expect(pricesOf(sheet)).toEqual({ A2: 200, A3: 300 });
    expect(talk(broken, both, ["leave"]).sheet).toMatchObject({ state: "sure", kept: [] });
  });

  it("RF-LP-21: one answer for all the rows with the same cause; the ones it does not reach are asked again", () => {
    const two: Cells = [
      head,
      ["A1", "Martillo", "consultar", 90],
      ["A2", "Pinza", "consultar", null],
      ["A3", "Sierra", 300, 270],
    ];
    const { sheet, asks } = talk(two, { ...both, inForce: before }, ["Contado", "leave"]);
    expect(asks).toEqual([howMuch, howMuch]);
    expect(sheet.kept).toEqual(["A2"]);
    expect(pricesOf(sheet)).toEqual({ A1: 90, A3: 300 });
  });

  it("RF-LP-21: a column the supplier moved is found by its title; one without title, by its place", () => {
    const asked = readAsking(broken, { ...both, inForce: before });
    const ruling = rulingFor(asked, "Contado");
    const moved: Cells = broken.map(
      ([code, name, price, cash]) => [code, name, cash, price] as Cells[number],
    );
    expect(pricesOf(readAsking(moved, { ...both, inForce: before }, [ruling]))["A1"]).toBe(90);
    const gone: Cells = broken.map((row, at) => (at ? row : ["Código", "Detalle", "Precio", "Otro"]));
    expect(readAsking(gone, { inForce: before }, [ruling]).state).toBe("asks");
    const nameless: Cells = broken.map((row, at) => (at ? row : ["Código", "Detalle", "Precio"]));
    const talked = talk(nameless, { inForce: before }, ["ninguna", "Columna sin título"]);
    expect(talked.sheet.state).toBe("sure");
    expect(pricesOf(talked.sheet)["A1"]).toBe(90);
  });
});

describe("another datum that can not be read (RF-LP-21)", () => {
  const withData = ["Código", "Detalle", "Precio", "IVA", "Bulto", "Oferta", "Unidad"];
  const fields = { vatRate: "IVA", unitsPerPack: "Bulto", offer: { price: "Oferta" }, unit: "Unidad" };
  const good: Cells = [withData, ["A1", "Martillo", 100, 21, 12, 80, "m"]];
  const sheet = (row: Cells[number]): Cells => [withData, row];
  const inForce = inForceOfProducts(known(good, { fields }));
  const asked = (row: Cells[number]) =>
    readAsking(sheet(row), { fields, inForce }).asked?.variants[0]?.question;
  const settled = (row: Cells[number], said: string): Product =>
    talk(sheet(row), { fields, inForce }, [said]).sheet.products[0] as Product;

  it("RF-LP-21: a VAT that does not exist, a pack that is not understood, an offer and a unit, each with its question", () => {
    const vat = ["A1", "Martillo", 100, 12, 21, 80, "m"];
    expect(asked(vat)?.ask).toBe("¿Qué IVA tiene este producto según la planilla?");
    expect(settled(vat, "Bulto").vatRateE2).toBe(2100);
    const pack = ["A1", "Martillo", 100, 21, "varias", 80, "m"];
    expect(asked(pack)?.ask).toBe("¿Cuántas unidades trae el bulto de este producto según la planilla?");
    expect(settled(pack, "Oferta").unitsPerPack).toBe(80);
    const offer = ["A1", "Martillo", 100, 21, 12, "consultar", "m"];
    expect(asked(offer)?.ask).toBe("¿Cuál es el precio de oferta de este producto según la planilla?");
    expect(settled(offer, "No tiene").offerPriceE4).toBeNull();
    expect(settled(offer, "Bulto").offerPriceE4).toBe(120_000);
    const unit = ["A1", "Martillo", 100, 21, 12, 80, "ciento"];
    expect(asked(unit)?.ask).toBe("El precio de este producto, ¿es de una sola unidad?");
    expect(settled(unit, "Sí, de una sola").listPriceE4).toBe(1_000_000);
    expect(talk(sheet(unit), { fields, inForce }, ["varias"]).sheet.kept).toEqual(["A1"]);
  });

  it("RF-LP-21: a cell that is no such datum is no answer: it asks again", () => {
    const ruling = rulingFor(
      readAsking(sheet(["A1", "Martillo", 100, 12, 21, 80, "m"]), { fields, inForce }),
      "Oferta",
    );
    const { asked: again } = readAsking(
      sheet(["A1", "Martillo", 100, 12, 21, 80, "m"]),
      { fields, inForce },
      [ruling],
    );
    expect(again?.key).toContain("(resto)");
  });

  it("RF-LP-21: a VAT written as a part of one", () => {
    const row = ["A1", "Martillo", 100, 12, 12, 0.105, "m"];
    expect(settled(row, "Oferta").vatRateE2).toBe(1050);
  });
});

describe("a code twice, and cells out of place (RF-LP-21)", () => {
  const twice: Cells = [...rows, ["A1", "Martillo", 150, 140]];

  it("RF-LP-21: a code with two prices asks which one; the same twice does not", () => {
    const asking = { ...both, inForce: before };
    const { asked } = readAsking(twice, asking);
    expect(asked?.variants[0]?.question).toMatchObject({
      ask: "El código A1 está dos veces. ¿Cuál de los dos vale?",
      options: [
        { text: "$ 100,00", note: "El de más arriba" },
        { text: "$ 150,00", note: "El de más abajo" },
      ],
    });
    expect(pricesOf(talk(twice, asking, ["más abajo"]).sheet)["A1"]).toBe(150);
    expect(pricesOf(talk(twice, asking, ["más arriba"]).sheet)["A1"]).toBe(100);
    expect(readAsking([...rows, rows[1] as Cells[number]], asking).state).toBe("sure");
    // The one chosen has a price nobody could read: it stays as it was.
    const unread: Cells = [...rows, ["A1", "Martillo", "consultar", 140]];
    expect(talk(unread, asking, ["más abajo"]).sheet.kept).toEqual(["A1"]);
  });

  it("RF-LP-21: a hidden price is one nobody sees: it asks, and it stays as it was", () => {
    const change = (sheet: { [key: string]: unknown }): void =>
      void (sheet["!cols"] = [{}, {}, { hidden: true }]);
    const { asks, sheet } = talk(rows, { ...both, inForce: before, change }, ["leave"]);
    expect(asks).toEqual([howMuch]);
    expect(sheet.kept).toEqual(["A1", "A2", "A3"]);
  });
});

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
    expect(pricesOf(talk(rows, asking, ["ninguna", "Contado"]).sheet)).toEqual({ A1: 90, A2: 180, A3: 270 });
  });

  it("RF-LP-21: another datum asks which of the two is the right one, in words", () => {
    const withData = ["Código", "Detalle", "Precio", "IVA", "Bulto", "Oferta", "Unidad", "Nota", "Hasta"];
    const list: Cells = [withData, ["A1", "Martillo", 100, 21, 12, 80, "m", "x 10 un. $ 70", "31/01/2027"]];
    const all = {
      ...{ vatRate: "IVA", unitsPerPack: "Bulto", unit: "Unidad", quantityNote: "Nota" },
      offer: { price: "Oferta", until: "Hasta" },
    };
    const inForce = inForceOfProducts(known(list, { fields: all }));
    const asked = (left: keyof typeof all, isFirst = false): string[] => {
      const less: Partial<typeof all> = { ...all };
      delete less[left];
      const pair = isFirst ? { fields: less, second: all } : { fields: all, second: less };
      // The first one does not read that column, and says so.
      const { sheet, rulings } = talk(list, { ...pair, inForce }, isFirst ? ["ninguna"] : []);
      const product = (said: string): Product =>
        readAsking(list, { ...pair, inForce }, [...rulings, rulingFor(sheet, said)]).products[0] as Product;
      const options = sheet.asked?.variants[0]?.question.options.map(({ text }) => text) ?? [];
      expect(sheet.asked?.variants[0]?.question.ask).toBeDefined();
      // Each answer is that reading's.
      const [one, other] = options as [string, string];
      const named = {
        vatRate: "vatRateE2",
        unitsPerPack: "unitsPerPack",
        unit: "unit",
        quantityNote: "quantityNote",
        offer: "offerPriceE4",
      } as const;
      const empty = isFirst ? one : other;
      expect(product(empty)[named[left]]).toBeNull();
      expect(product(isFirst ? other : one)[named[left]]).not.toBeNull();
      return options;
    };
    expect(asked("vatRate")).toEqual(["21 %", "No lo dice"]);
    expect(asked("unitsPerPack")).toEqual(["12 unidades", "No dice cuántas trae"]);
    expect(asked("unit")).toEqual(["Por m", "Por unidad"]);
    expect(asked("quantityNote", true)).toEqual(["Sin descuento", "x 10 un. $ 70"]);
    expect(asked("offer", true)).toEqual(["Sin oferta", "$ 80,00, hasta el 31/01"]);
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
