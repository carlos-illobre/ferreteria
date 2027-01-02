// What the screen of a sheet on its way says of it (CU-04, RF-LP-21, RF-LP-22, RF-LP-23).
import { expect, it } from "vitest";
import type { SheetQuestion, SheetResult } from "@shared/lists/sheetPathTypes";
import {
  averageText,
  cellsText,
  importingText,
  pathTitle,
  rowsText,
  solvesText,
  turnText,
  unreadText,
} from "./pathTexts";
import { sheetAddress } from "./sheetAddress";
import { columnName } from "./sheetTexts";

const asked = (said: Partial<SheetQuestion>): SheetQuestion => said as SheetQuestion;

it("RF-LP-21: its title is the supplier, or that it is new", () => {
  const path = {
    sheetId: "x",
    file: "lista.xlsx",
    supplier: "ERPA",
    undo: null,
    step: { kind: "processing", isFirstTime: true },
  } as const;
  expect([pathTitle(path, false), pathTitle(path, true)]).toEqual(["Planilla de ERPA", "ERPA"]);
  expect(pathTitle({ ...path, supplier: null }, true)).toBe("Planilla nueva");
});

it("RF-LP-21: which question it is, without a count when the next ones depend on the answer", () => {
  expect(turnText(asked({ turn: { at: 2, of: 3 }, isBeforeImporting: false }))).toBe("Pregunta 2 de 3");
  expect(turnText(asked({ turn: null, isBeforeImporting: true }))).toBe("Antes de importar");
  expect(turnText(asked({ turn: null, isBeforeImporting: false }))).toBe("Una pregunta");
});

it("RF-LP-21: how many rows the answer settles, only when there are more than the one in sight", () => {
  expect(solvesText(asked({ solves: 1 }))).toBeNull();
  expect(solvesText(asked({ solves: 1200 }))).toBe("La respuesta vale para 1.200 filas.");
});

it("RF-LP-07: how much the prices moved", () => {
  expect([averageText(null), averageText(4.2), averageText(-2.1)]).toEqual([
    null,
    "+ 4,2 % en promedio",
    "− 2,1 % en promedio",
  ]);
});

it("CU-04: the rows that were not read", () => {
  expect(rowsText([88])).toBe("Fila 88");
  expect(rowsText([640, 1312])).toBe("Filas 640 y 1.312");
  expect(rowsText([1, 2, 3])).toBe("Filas 1, 2 y 3");
  expect(rowsText([1, 2, 3, 4, 5])).toBe("Filas 1, 2, 3 y 2 más");
  const reason = { title: "No tienen precio", tab: "Lista", rows: [88] };
  expect(unreadText({ ...reason, note: "Dicen «consultar»." })).toBe("Dicen «consultar». Fila 88");
  expect(unreadText({ ...reason, note: "" })).toBe("Fila 88");
});

it("RF-LP-22: how many cells were checked", () => {
  expect(cellsText({ cellCount: 8204 } as SheetResult)).toBe("Coinciden 8.204 celdas de datos.");
});

it("RF-LP-21: a column by its title, or by its letter", () => {
  expect(columnName({ at: 5, title: "Contado" })).toBe("la columna «Contado»");
  expect([columnName({ at: 5, title: "" }), columnName(undefined)]).toEqual(["la columna F", "la planilla"]);
});

it("RF-LP-23: the address of a sheet, and at one of its rows", () => {
  expect(sheetAddress("a b")).toBe("/lists/sheet/a%20b");
  expect(sheetAddress("x", { tab: "Hoja 1", row: 214 })).toBe("/lists/sheet/x?tab=Hoja%201&row=214");
});

it("RF-LP-21: how long until it is imported", () => {
  expect([importingText(10), importingText(1), importingText(0)]).toEqual([
    "Se importa en 10 segundos",
    "Se importa en 1 segundo",
    "Importando la lista…",
  ]);
});
