// RF-LP-23 RF-LP-24 ADR-0067 §8: a product's row in its supplier's sheet, read from the file each time, and «Está mal».
import { readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { utils, write, type WorkSheet } from "xlsx";
import { holdOnly } from "@backend/app/permissionFixtures";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import { shownEntries } from "@backend/app/shownEntryFixtures";
import type { PriceDoubt, ProductRow } from "@shared/lists/productRowTypes";
import type { ShippedRecipe } from "../shippedRecipes";
import { listsApp, postJson, sheetOf, testRecipe, type ListsApp } from "../testLists";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("../shippedRecipes", () => ({ shippedRecipes }));

afterEach(() => void shippedRecipes.splice(0));

const xlsx = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
type Rows = (string | number)[][];

const fileOf = (rows: Rows, change: (sheet: WorkSheet) => void = () => undefined): Uint8Array => {
  const sheet = utils.aoa_to_sheet(rows);
  change(sheet);
  return write({ SheetNames: ["Precios"], Sheets: { Precios: sheet } }, { type: "buffer" }) as Uint8Array;
};

const imported = async (rows: Rows, change?: (sheet: WorkSheet) => void): Promise<ListsApp> => {
  shippedRecipes.push(testRecipe("erpa", "ERPA"));
  const app = await listsApp();
  const answer = await app.importFile(fileOf(rows, change), { fileName: "ERPA 14-12-2026.xlsx", type: xlsx });
  expect(answer.kind).toBe("imported");
  return app;
};

const idOf = async ({ db }: ListsApp, code: string): Promise<string> =>
  (await db.selectFrom("product").select("id").where("code", "=", code).executeTakeFirstOrThrow()).id;
const rowNow = async (app: ListsApp, code: string): Promise<ProductRow> =>
  (await app.request(`/api/lists/productRow/${await idOf(app, code)}`)).json() as Promise<ProductRow>;

const list: Rows = [
  ["erpa", "Código", "Precio"],
  ["00101", "Martillo", 1234.5],
  ["A2", "Pinza", 20],
];

describe("a product's row in its supplier's sheet (RF-LP-23)", { timeout: 30_000 }, () => {
  it("RF-LP-23: with the supplier's titles, as the file shows each cell, the price's marked, and the day of the list", async () => {
    const app = await imported(list, (sheet) => {
      Object.assign(sheet["C2"] as object, { z: "#,##0.00" });
      sheet["!cols"] = [{}, {}, {}, { hidden: true }];
    });
    const found = await rowNow(app, "00101");
    expect(found).toMatchObject({
      ...{ supplier: "ERPA", state: "found", isGone: false, keptSince: null, waiting: null, doubt: null },
      list: { file: "ERPA 14-12-2026.xlsx", day: "14/12/2026" },
      rows: [{ tab: "Precios", row: 2 }],
      ...{ sheetId: expect.any(String), fileUrl: expect.stringMatching(/^\/api\/files\/.*\.xlsx$/) },
    });
    expect(found.rows[0]?.cells).toEqual([
      { column: 0, title: "erpa", text: "00101", isNumber: false, datum: "code" },
      { column: 1, title: "Código", text: "Martillo", isNumber: false, datum: "name" },
      { column: 2, title: "Precio", text: "1.234,50", isNumber: true, datum: "price" },
    ]);
  });

  it("RF-LP-23: its code is looked for in the file, zeros apart: twice, both rows; in none, it says so; never a kept row", async () => {
    const twice = await imported([...list, ["00101", "Martillo", 1234.5]]);
    expect((await rowNow(twice, "00101")).rows.map(({ row }) => row)).toEqual([2, 4]);
    await twice.db.updateTable("product").set({ code: "101" }).where("code", "=", "00101").execute();
    expect((await rowNow(twice, "101")).rows).toHaveLength(2);
    await twice.db.updateTable("product").set({ code: "ZZ", list_row: 3 }).where("code", "=", "A2").execute();
    expect(await rowNow(twice, "ZZ")).toMatchObject({ state: "notFound", rows: [], hiddenColumns: 0 });
  });

  it("RF-LP-23: of an import of before, which kept no place, its code is found all the same", async () => {
    const app = await imported(list);
    await app.db.updateTable("product").set({ list_cells: null, list_row: null, list_sheet: null }).execute();
    const { state, rows } = await rowNow(app, "A2");
    expect([state, rows[0]?.row]).toEqual(["found", 3]);
    expect(rows[0]?.cells.every(({ datum }) => datum === null)).toBe(true);
  });

  it("RF-LP-23 RF-LP-21: «sin actualizar», with the day of the list of its price; a product that is gone; a newer sheet waiting", async () => {
    const app = await imported(list);
    await app.db.updateTable("product").set({ is_price_kept: 1 }).where("code", "=", "A2").execute();
    await app.db.updateTable("product").set({ status: "discontinued" }).where("code", "=", "00101").execute();
    app.setNow("2026-12-17T15:00:00.000Z");
    await app.importSheet(sheetOf("erpa", [["A2", "Pinza", 9999]]), { fileName: "nueva.csv" });
    expect(await rowNow(app, "A2")).toMatchObject({
      keptSince: "14/12/2026",
      waiting: { file: "nueva.csv", uploadedAt: "Hoy, 12:00" },
    });
    expect((await rowNow(app, "00101")).isGone).toBe(true);
  });

  it("RF-LP-23 RF-CF-07: without its file it says so; of a product there is not, 404", async () => {
    const app = await imported(list);
    for (const name of readdirSync(app.filesDir)) rmSync(join(app.filesDir, name));
    expect(await rowNow(app, "A2")).toMatchObject({
      state: "noFile",
      rows: [],
      sheetId: null,
      fileUrl: null,
    });
    expect((await app.request("/api/lists/productRow/otro")).status).toBe(404);
  });

  it("RF-LP-23: only for whoever gets its list price today; the sheet and its file, each with its own permission", async () => {
    const app = await imported(list);
    const id = await idOf(app, "A2");
    await holdOnly(app, ["sell.charge"]);
    const seen = (await (await app.request(`/api/lists/productRow/${id}`)).json()) as ProductRow;
    expect(seen).toMatchObject({ state: "found", sheetId: null, fileUrl: null });
    await holdOnly(app, ["lists.view"]);
    expect((await app.request(`/api/lists/productRow/${id}`)).status).toBe(403);
  });
});

describe("«Está mal» (RF-LP-24)", { timeout: 30_000 }, () => {
  const report = (app: ListsApp, body: object): Promise<Response> =>
    app.request("/api/lists/priceDoubt", postJson(body));

  it("RF-LP-24: it opens one anomaly, marks the product everywhere, and somebody settles it", async () => {
    const app = await imported(list);
    const productId = await idOf(app, "A2");
    const doubt = (await (await report(app, { productId, note: "Dice 25" })).json()) as PriceDoubt;
    expect(doubt).toEqual({ by: "Alguien", when: "Hoy, 12:00", note: "Dice 25" });
    await report(app, { productId });
    expect(await shownAnomalies(app)).toMatchObject([
      {
        title: "Avisaron que un precio está mal",
        what: "Pinza",
        detail: {
          note: "Dice 25",
          facts: [
            ["Proveedor", "ERPA"],
            ["Precio de lista", "$ 20"],
            ["Fila", "3 de «Precios»"],
          ],
        },
      },
    ]);
    const file = await (await app.request(`/api/product/file?id=${productId}`)).json();
    expect(file).toMatchObject({ file: { product: { isPriceDoubted: true } } });
    expect((await rowNow(app, "A2")).doubt?.note).toBe("Dice 25");
    const settle = { productId, result: "right" };
    const settled = await app.request("/api/lists/settleDoubt", postJson(settle));
    expect(await settled.json()).toMatchObject({ state: "found", doubt: null });
    expect((await app.request("/api/lists/settleDoubt", postJson(settle))).status).toBe(409);
    expect(await app.db.selectFrom("anomaly").select("closed_at").execute()).toEqual([
      { closed_at: "2026-12-16T15:00:00.000Z" },
    ]);
    expect((await shownEntries(app.db)).slice(-4).map(({ text }) => text)).toEqual([
      "Avisó que el precio de Pinza está mal",
      "Avisó que el precio de Pinza está mal",
      "Resolvió el precio en duda de Pinza",
      "Resolvió el precio en duda de Pinza",
    ]);
  });

  it("RF-LP-24: whoever sells may say it, but not settle it", async () => {
    const app = await imported(list);
    const productId = await idOf(app, "A2");
    await holdOnly(app, ["sell.charge"]);
    expect((await report(app, { productId })).status).toBe(200);
    expect(
      (await app.request("/api/lists/settleDoubt", postJson({ productId, result: "right" }))).status,
    ).toBe(403);
  });
});
