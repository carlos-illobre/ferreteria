// RF-LP-21 ADR-0067 §5: a slip of the finger over a price: what is offered may be a price, and what does not fit is asked again.
import { describe, expect, it } from "vitest";
import { inForceOfProducts, pricesOf, questionOf, readAsking, talk, type Cells } from "./askingFixtures";

const titles = ["Id", "Código", "Detalle", "Precio", "Contado", "Bulto", "IVA", "Cód. de barras", "Vence"];
const rows: Cells = [
  titles,
  ...Array.from({ length: 20 }, (_, at) => [
    ...[1, `A${at}`, `Artículo ${at}`, 100 + at * 7, 90 + at * 7, 12, 21],
    ...[7790000000000 + at * 11, "1/9/2026"],
  ]),
];
const fields = { code: "Código", unitsPerPack: "Bulto", vatRate: "IVA", barcodes: ["Cód. de barras"] };
const before = inForceOfProducts(readAsking(rows, { fields }).products);
const asking = { fields, inForce: before };
const withPrice = (price: string | number, at = 3): Cells =>
  rows.map((row, one) => (one === at ? [...row.slice(0, 3), price, ...row.slice(4)] : row)) as Cells;
const columnsAsked = ["ninguna"];

describe("a price that jumps (RF-LP-20, RF-LP-21)", () => {
  const sheet = talk(withPrice(342), asking, columnsAsked).sheet;

  it("RF-LP-21: it says from what to what, and its two answers are words", () => {
    expect(questionOf(sheet)).toMatchObject({
      ask: "El precio pasó de $ 114,00 a $ 342,00. ¿Está bien?",
      options: [
        { text: "Sí, vale $ 342,00" },
        { text: "No: que siga con $ 114,00", note: expect.stringContaining("sin actualizar") },
      ],
      canPoint: true,
    });
  });

  it("RF-LP-21: only what may be a price can be pointed at: no id, code, barcode, pack, VAT nor date", () => {
    const { piece } = questionOf(sheet);
    expect(piece?.pointable.map((place) => piece.columns[place]?.title)).toEqual(["Precio", "Contado"]);
  });

  it("RF-LP-21: yes loads it and no leaves it as it was", () => {
    expect(pricesOf(talk(withPrice(342), asking, [...columnsAsked, "Sí, vale"]).sheet)["A2"]).toBe(342);
    expect(talk(withPrice(342), asking, [...columnsAsked, "No: que siga"]).sheet).toMatchObject({
      ...{ state: "sure", kept: ["A2"] },
    });
  });
});

describe("a cell of another column (RF-LP-21)", () => {
  const other = [...columnsAsked, "«Contado»"];

  it("RF-LP-21: it is offered among the ones that may be a price, and said once it is asked again", () => {
    const once = talk(withPrice("consultar"), asking, other).sheet;
    expect(questionOf(once).options.map(({ note }) => note)).toEqual(["Columna «Contado»"]);
    expect(questionOf(once).notice).toContain("no es la columna");
    const twice = talk(withPrice("consultar"), asking, [...other, "«Contado»"]).sheet;
    expect(pricesOf(twice)["A2"]).toBe(104);
  });

  it("RF-LP-21: of a new product too; and of one more row, only the ones that were seen", () => {
    const broken = withPrice("consultar");
    const more = [...broken, [...(broken[3] as Cells[number]).with(1, "N1").with(2, "Nuevo")]] as Cells;
    const first = talk(more, asking, other).sheet;
    expect(questionOf(first)).toMatchObject({
      notice: expect.stringContaining("no es la columna"),
      solves: 2,
    });
    const { rulings } = talk(broken, asking, other);
    expect(questionOf(readAsking(more, asking, rulings))).toMatchObject({ solves: 2 });
  });

  it("RF-LP-21: «Ninguno de estos» says what happens then", () => {
    const fault = talk(withPrice("consultar"), asking, columnsAsked).sheet;
    expect(questionOf(fault).other?.example).toContain("sigue con $ 114,00");
  });
});
