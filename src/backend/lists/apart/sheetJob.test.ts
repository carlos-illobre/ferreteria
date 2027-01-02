// RF-LP-03 RF-LP-21 ADR-0067 §4 §6: whose list a sheet is, and its two readings: of one recipe, of two, of none, or by an old reader because a
// person chose it. In this process: readApart runs the same in one apart.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { recipeWith } from "../recipe/recipeFixtures";
import { inForceOfProducts, readAsking, workbook, type Cells } from "../settle/askingFixtures";
import { readBoth } from "../settle/fileFixtures";
import type { JobRecipe, SheetJobAnswer, SheetJobInput } from "./jobTypes";
import { sheetJob } from "./sheetJob";

const rows: Cells = [
  ["Código", "Detalle", "Precio"],
  ["A1", "Martillo", 100],
  ["A2", "Pinza", 200],
];
const recipe = (formatId: string, supplier: string, titles = ["Código", "Detalle"]): JobRecipe => {
  const own = { ...recipeWith({ header: { titles } }, { isWithVat: false }), supplier };
  return { id: formatId, formatId, recipe: own, second: own, rulings: [] };
};
const input = { inForce: {}, rulings: [], isByReader: false, isDraft: false, other: null };

const job = (given: Partial<SheetJobInput>, bytes = workbook({ Lista: rows })): SheetJobAnswer =>
  sheetJob({ ...input, ...readBoth(bytes), fileName: "lista.xlsx", recipes: [], ...given });

describe("whose list it is (RF-LP-03)", () => {
  it("RF-LP-03: of the recipe whose tables it has; of two, of the supplier that has those products in force", () => {
    const [one, other] = [recipe("uno", "Uno"), recipe("dos", "Dos")];
    const inForce = { Dos: inForceOfProducts(readAsking(rows).products) };
    expect(job({ recipes: [one, recipe("tres", "Tres", ["Artículo", "Detalle"])] })).toMatchObject({
      kind: "read",
      sheet: { formatId: "uno", supplier: "Uno" },
      sizes: [{ name: "Lista", rows: 3 }],
    });
    expect(job({ recipes: [one, other], inForce })).toMatchObject({ sheet: { supplier: "Dos" } });
    expect(job({ recipes: [one, other] })).toMatchObject({ kind: "two", formatIds: ["uno", "dos"] });
  });

  it("RF-LP-02: of none: why, and whether an old reader knows it", () => {
    expect(job({})).toMatchObject({ kind: "none", reader: null, fault: null });
    const noPrice = [rows[0], ["", "", ""]] as Cells;
    expect(job({ recipes: [recipe("uno", "Uno")] }, workbook({ Lista: noPrice }))).toMatchObject({
      kind: "none",
      fault: "No leyó ningún producto.",
    });
    const lacking = recipe("uno", "Uno");
    lacking.recipe = recipeWith({ fields: { price: "Neto" } });
    expect(job({ recipes: [lacking] })).toMatchObject({
      kind: "none",
      fault: expect.stringContaining('"Neto"'),
    });
  });

  it("RF-LP-02: a draft is tried whatever its titles; a mistake of ours is not taken as one of the sheet", () => {
    const draft = recipe("uno", "Uno", ["Artículo", "Detalle"]);
    expect(job({ recipes: [draft], isDraft: true })).toMatchObject({
      kind: "none",
      fault: expect.stringContaining("No se encontró el encabezado"),
    });
    const broken = { ...draft, recipe: { ...draft.recipe, blocks: undefined } } as never;
    expect(() => job({ recipes: [broken], isDraft: true })).toThrow(TypeError);
  });

  it("RF-LP-21: rows the file itself lost: nobody is asked about what can not be seen", () => {
    const { book, ...rest } = readBoth(workbook({ Lista: rows }));
    const lost = book.map((sheet) => ({ ...sheet, lostRows: 2 }));
    const given = { ...input, ...rest, book: lost, fileName: "l.csv", recipes: [recipe("uno", "Uno")] };
    expect(sheetJob(given)).toMatchObject({
      sheet: { state: "notUnderstood", causeKinds: expect.arrayContaining(["lost"]) },
    });
  });

  it("RNF-30: a sheet that can not be shown can not be checked", () => {
    expect(job({ recipes: [recipe("uno", "Uno")], tabs: null } as never)).toMatchObject({ kind: "hidden" });
  });
});

describe("the second reading (RF-LP-21)", () => {
  it("RF-LP-21: without one, or if it reads nothing, the recipe has to be written again", () => {
    const alone = { ...recipe("uno", "Uno"), second: null };
    expect(job({ recipes: [alone] })).toMatchObject({ sheet: { state: "redo", secondBy: null } });
    const lacking = { ...alone, second: recipeWith({ header: { titles: ["Artículo", "Detalle"] } }) };
    expect(job({ recipes: [lacking] })).toMatchObject({ sheet: { state: "redo" } });
    const nothing = recipeWith({ ignore: [{ value: "Código", is: "filled" }] });
    expect(job({ recipes: [{ ...alone, second: nothing }] })).toMatchObject({ sheet: { state: "redo" } });
  });

  it("RF-LP-21: a suggested price the supplier hid is no doubt: nothing is paid by it", () => {
    const withSuggested = rows.map((row, at) => [...row, at ? 130 : "Sugerido"]) as Cells;
    const hide = (sheet: { [key: string]: unknown }): void =>
      void (sheet["!cols"] = [{}, {}, {}, { hidden: true }]);
    const asking = { fields: { suggestedPrice: "Sugerido" }, change: hide };
    expect(readAsking(withSuggested, asking).state).toBe("sure");
  });

  it("ADR-0067 §6: «Importar con el lector de antes» passes the questions of any first list", () => {
    const bytes = readFileSync("docs/analisis/muestras/Lista 3GE 26-08-26.xlsx");
    const read = job({ isByReader: true, fileName: "Lista 3GE 26-08-26.xlsx" }, bytes);
    expect(read).toMatchObject({
      kind: "read",
      sheet: { state: "asks", secondBy: "reader", recipeId: null, supplier: "3GE" },
    });
    expect(job({ isByReader: true })).toMatchObject({ kind: "none" });
  });
});
