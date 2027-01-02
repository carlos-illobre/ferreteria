// RF-LP-21 ADR-0067 §8: what is written beside a price, or over some of them, and changes what is paid.
import { describe, expect, it } from "vitest";
import type * as xlsx from "xlsx";
import { inForceOfProducts, listOf, questionOf, readAsking, talk, type Cells } from "./askingFixtures";
import { isRemembered } from "./causeTypes";
import { changesPrices, markIn } from "./termCauses";

const rows = listOf(20);
const before = inForceOfProducts(readAsking(rows).products);

describe("beside the price", () => {
  it.each(["$ 1.234,50", "ARS 12", "5 c/u", "AR$ 7", "12 pesos", "$ 1.234,-"])(
    "RF-LP-21: «%s» is in pesos, and of each one",
    (text) => expect(markIn(text)).toBe(""),
  );
  it.each(["U$ 12", "DOL 5", "UYU 3", "12 Dls.", "7 x 10 u", "3 + IVA", "9 %", "-3", "$ -3,50"])(
    "RF-LP-21: «%s» is asked about",
    (text) => expect(markIn(text)).not.toBe(""),
  );

  const formatted = (z: string) => (sheet: xlsx.WorkSheet) => {
    for (const cell of ["C2", "C3"]) (sheet[cell] as xlsx.CellObject).z = z;
  };

  it("RF-LP-21: a currency nobody knows, that only the format says", () => {
    const asking = { inForce: before, change: formatted('"DOL" #,##0.00') };
    const sheet = readAsking(rows, asking);
    expect(sheet.causeKinds).toEqual(["mark"]);
    expect(questionOf(sheet)).toMatchObject({
      ...{ why: "La planilla escribe «dol» con el precio.", solves: 2 },
      ask: "El precio de este producto, ¿está en pesos y es de cada uno?",
    });
    const no = talk(rows, asking, ["que sigan con el precio de ahora"]);
    expect(no.sheet).toMatchObject({ state: "sure", kept: ["A0", "A1"] });
    const yes = talk(rows, asking, ["Sí, en pesos"]);
    expect([yes.sheet.state, yes.rulings.some(isRemembered)]).toEqual(["sure", false]);
  });

  it("RF-LP-21: pesos in the format ask nothing", () => {
    expect(readAsking(rows, { inForce: before, change: formatted('"$" #,##0.00') }).state).toBe("sure");
  });
});

describe("a note of the sheet", () => {
  it.each([
    ...["+10 % desde acá", "Recargo por flete", "Precios por 100 unidades", "x 10 u", "Valores por ciento"],
    ...["Dto. 5 pago contado", "Precio por caja"],
  ])("RF-LP-21: «%s» may change them", (text) => expect(changesPrices(text)).toBe(true));
  it.each(["IVA 21 %", "10,5% de IVA", "Precios sin IVA", "Lista 14/8/2026", "TORNILLOS 6 X 100"])(
    "RF-LP-21: «%s» does not",
    (text) => expect(changesPrices(text)).toBe(false),
  );

  const noted: Cells = [...rows.slice(0, 8), ["+10 % desde acá", null, null], ...rows.slice(8)];

  it("RF-LP-21: it is asked about, and the same one is not asked again", () => {
    const { sheet, asks, rulings } = talk(noted, { inForce: before }, ["No, o ya están"]);
    expect(asks).toEqual(["¿Alguno de estos textos de la planilla cambia lo que pagamos?"]);
    expect([sheet.state, rulings.every(isRemembered)]).toEqual(["sure", true]);
    expect(talk(noted, { inForce: before }, ["Sí, cambia"]).sheet.state).toBe("redo");
  });

  it("RF-LP-21: what a product's row says is of that product, and a tab nobody needs says nothing", () => {
    const sheets = {
      Lista: rows,
      Cambios: [["A1", "Artículo 1", "Descuento 20 %"]] as Cells,
      Otra: [["Recargos 10 %", 5, 6]] as Cells,
    };
    const { sheet, asks } = talk(sheets, { inForce: before }, ["No, o ya están"]);
    expect(asks).toHaveLength(1);
    expect(sheet.causeKinds).not.toContain("note");
  });
});
