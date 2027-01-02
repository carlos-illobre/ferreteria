// RF-LP-21 ADR-0067 §5: each doubt over some rows as a question: what it asks, its options, and what each answer does to the product. An answer picks
// a cell of the row, one of the two readings, or leaves the product with its price of before.
import { describe, expect, it } from "vitest";
import {
  inForceOfProducts,
  listOf,
  pricesOf,
  readAsking,
  rulingFor,
  talk,
  type Cells,
} from "./askingFixtures";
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

  it("RF-LP-21: an answer is only for the rows that were seen: of another sheet, or of one more row, it is asked again", () => {
    const ruling = rulingFor(readAsking(broken, { ...both, inForce: before }), "Contado");
    expect(isRemembered(ruling)).toBe(false);
    const more: Cells = [...broken.slice(0, 2), ["A2", "Pinza", "consultar", 180], ...rows.slice(3)];
    const sheet = readAsking(more, { ...both, inForce: before }, [ruling]);
    expect(sheet).toMatchObject({ state: "asks", asked: { rowKeys: [expect.stringContaining("pinza")] } });
    expect(sheet.products.find(({ code }) => code === "A1")?.listPriceE4).toBe(900_000);
  });

  it("RF-LP-21: a new product left out by an answer is said in the result; one that was read after all is not", () => {
    const more: Cells = [...rows, ["N1", "Nuevo", "consultar", 50]];
    const asked = readAsking(more, { ...both, inForce: before });
    expect(asked.unread).toHaveLength(1);
    const left = readAsking(more, { ...both, inForce: before }, [rulingFor(asked, "leave")]);
    expect(left).toMatchObject({
      state: "sure",
      kept: [],
      unread: [{ row: more.length, reason: expect.stringContaining("quedó afuera") }],
    });
    const loaded = readAsking(more, { ...both, inForce: before }, [rulingFor(asked, "Contado")]);
    expect(loaded).toMatchObject({ state: "sure", unread: [] });
  });

  it("RF-LP-20: a jump in a column without a title is asked about, by its place", () => {
    const nameless = (by: number): Cells =>
      listOf(12).map((row, at) =>
        at ? [row[0], row[1], Number(row[2]) * (at === 3 ? by : 1)] : ["Código", "Detalle", null],
      ) as Cells;
    const asking = { fields: { price: { from: { column: { place: 3 } } } } };
    const inForce = inForceOfProducts(readAsking(nameless(1), asking).products);
    expect(readAsking(nameless(4), { ...asking, inForce }).causeKinds).toEqual(["jump"]);
  });

  it("RF-LP-21: a column without a title is taken by its place", () => {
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

  it("RF-LP-21: with all the rows around it hidden, there is no piece of the sheet to show", () => {
    const change = (sheet: { [key: string]: unknown }): void =>
      void (sheet["!rows"] = Array.from({ length: 9 }, () => ({ hidden: true })));
    const { asked } = readAsking(rows, { ...both, inForce: before, change });
    expect(asked?.variants[0]?.question.piece).toBeNull();
  });

  it("RF-LP-21: a hidden price is one nobody sees: it asks, and it stays as it was", () => {
    const change = (sheet: { [key: string]: unknown }): void =>
      void (sheet["!cols"] = [{}, {}, { hidden: true }]);
    const { asks, sheet } = talk(rows, { ...both, inForce: before, change }, ["leave"]);
    expect(asks).toEqual([howMuch]);
    expect(sheet.kept).toEqual(["A1", "A2", "A3"]);
  });
});
