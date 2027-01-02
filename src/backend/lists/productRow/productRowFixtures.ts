// Tests only: a supplier's list of two products, imported, and the row of one of them (RF-LP-23).
import { expect } from "vitest";
import { utils, write, type WorkSheet } from "xlsx";
import type { ProductRow } from "@shared/lists/productRowTypes";
import { shippedRecipes } from "../shippedRecipes";
import { listsApp, testRecipe, type ListsApp } from "../testLists";

const xlsx = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
type Rows = (string | number)[][];

const fileOf = (rows: Rows, change: (sheet: WorkSheet) => void = () => undefined): Uint8Array => {
  const sheet = utils.aoa_to_sheet(rows);
  change(sheet);
  return write({ SheetNames: ["Precios"], Sheets: { Precios: sheet } }, { type: "buffer" }) as Uint8Array;
};

export const imported = async (rows: Rows, change?: (sheet: WorkSheet) => void): Promise<ListsApp> => {
  shippedRecipes.push(testRecipe("erpa", "ERPA"));
  const app = await listsApp();
  const answer = await app.importFile(fileOf(rows, change), { fileName: "ERPA 14-12-2026.xlsx", type: xlsx });
  expect(answer.kind).toBe("imported");
  return app;
};

export const idOf = async ({ db }: ListsApp, code: string): Promise<string> =>
  (await db.selectFrom("product").select("id").where("code", "=", code).executeTakeFirstOrThrow()).id;
export const rowNow = async (app: ListsApp, code: string): Promise<ProductRow> =>
  (await app.request(`/api/lists/productRow/${await idOf(app, code)}`)).json() as Promise<ProductRow>;

export const list: Rows = [
  ["erpa", "Código", "Precio"],
  ["00101", "Martillo", 1234.5],
  ["A2", "Pinza", 20],
];
