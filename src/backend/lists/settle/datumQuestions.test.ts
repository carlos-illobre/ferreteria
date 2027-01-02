// RF-LP-21 ADR-0067 §8: each datum but the price, when it can not be read: its question, and what each answer does.
import { describe, expect, it } from "vitest";
import { inForceOfProducts, readAsking, rulingFor, talk, type Cells } from "./askingFixtures";
import { type Product } from "./causeTypes";

const known = (rows: Cells, asking = {}): Product[] => readAsking(rows, asking).products;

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
    expect(settled(offer, "Precio").offerPriceE4).toBe(1_000_000);
    const unit = ["A1", "Martillo", 100, 21, 12, 80, "ciento"];
    expect(asked(unit)?.ask).toBe("El precio de este producto, ¿es de una sola unidad?");
    expect(settled(unit, "Sí, de una sola").listPriceE4).toBe(1_000_000);
    expect(talk(sheet(unit), { fields, inForce }, ["varias"]).sheet.kept).toEqual(["A1"]);
  });

  it("RF-LP-21: only what may be that datum is offered, and a cell that is not is no answer: it asks again", () => {
    const row = sheet(["A1", "Martillo", 100, 12, 21, 80, "m"]);
    const first = readAsking(row, { fields, inForce });
    expect(first.asked?.variants[0]?.question.options.map(({ note }) => note)).toEqual(["Columna «Bulto»"]);
    const wrong = { kind: "cell" as const, title: "Oferta", column: 5 };
    const ruling = { ...rulingFor(first, "Bulto"), choice: wrong };
    expect(readAsking(row, { fields, inForce }, [ruling]).asked?.key).toContain("(resto)");
  });

  it("RF-LP-21: a VAT written as a part of one", () => {
    const row = ["A1", "Martillo", 100, 12, 12, 0.105, "m"];
    expect(settled(row, "Oferta").vatRateE2).toBe(1050);
  });
});
