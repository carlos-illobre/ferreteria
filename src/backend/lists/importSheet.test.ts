// Importing a list against the real server with made-up parsers (CU-04 steps 2–5, RF-LP-01, RF-LP-03, RF-LP-07).
import { afterEach, describe, expect, it, vi } from "vitest";
import { zipBomb } from "@backend/app/zipBomb";
import type { ParserContract } from "./parserContract";
import {
  firstRows as first,
  listed,
  listsApp,
  secondRows as second,
  postJson,
  sheetOf,
  testParser,
  type ListsApp,
} from "./testLists";

const { parsers } = vi.hoisted(() => ({ parsers: [] as ParserContract[] }));
vi.mock("./parsers", () => ({ parsers }));

afterEach(() => void parsers.splice(0));

const products = ({ db }: ListsApp) =>
  db
    .selectFrom("product")
    .select(["code", "status", "list_price_e4", "search_text", "catalog_version"])
    .orderBy("code")
    .execute();

// Each test reads its sheets as the server does, each in a process of its own (readBook, RNF-30): slower than the
// default 5 s under a loaded machine.
describe("importing a list (CU-04)", { timeout: 20_000 }, () => {
  it("RF-LP-01 RF-LP-03: the parser declares the supplier; its products go into the catalog", async () => {
    parsers.push(testParser("erpa", "ERPA"));
    const app = await listsApp();
    const answer = await app.importSheet(sheetOf("erpa", first), { fileName: "Lista ERPA.csv" });
    expect(answer).toMatchObject({
      kind: "imported",
      changedCount: 0,
      list: {
        supplier: "ERPA",
        file: "Lista ERPA.csv",
        importedAt: "Hoy, 12:00",
        productCount: 3,
        state: "new",
      },
    });
    expect(answer.kind === "imported" && answer.list.vat).toEqual({
      label: "Sin IVA",
      source: "lo dice la planilla",
    });
    expect(await products(app)).toEqual([
      {
        code: "L1",
        status: "listed",
        list_price_e4: 1_000_000,
        search_text: "llave acetica 13 mm l1",
        catalog_version: 1,
      },
      {
        code: "L2",
        status: "listed",
        list_price_e4: 2_000_000,
        search_text: "pinza universal l2",
        catalog_version: 1,
      },
      {
        code: "L3",
        status: "listed",
        list_price_e4: 3_000_000,
        search_text: "sierra copa l3",
        catalog_version: 1,
      },
    ]);
    expect(await app.db.selectFrom("product_barcode").select(["code", "is_from_list"]).execute()).toEqual([
      { code: "7790001", is_from_list: 1 },
    ]);
  });

  it("CU-04 step 5: the supplier's first list has nothing to compare with", async () => {
    parsers.push(testParser("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", first));
    expect((await listed(app)).lastImport).toEqual({
      supplier: "ERPA",
      when: "hoy",
      newCount: 3,
      changedCount: 0,
      upCount: 0,
      goneCount: 0,
      unreadCount: 0,
      averageChange: null,
      topRises: [],
    });
  });

  it("RF-LP-07: the next list replaces it: risen, fallen, new and discontinued, with the history", async () => {
    parsers.push(testParser("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", [...first, ["L5", "Martillo", 50]]), { fileName: "noviembre.csv" });
    app.setNow("2026-12-17T15:00:00.000Z");
    const answer = await app.importSheet(sheetOf("erpa", second), { fileName: "diciembre.csv" });
    expect(answer).toMatchObject({ kind: "imported", changedCount: 3 });
    const data = await listed(app);
    expect(data.lastImport).toMatchObject({
      newCount: 1,
      changedCount: 3,
      upCount: 2,
      goneCount: 1,
      averageChange: 5,
    });
    expect(data.lastImport?.topRises).toMatchObject([
      { name: "Pinza universal", code: "L2", before: 200, now: 230 },
      { name: "Llave acética 13 mm", code: "L1", before: 100, now: 110 },
    ]);
    expect(data.pastImports).toMatchObject([
      { supplier: "ERPA", file: "noviembre.csv", importedAt: "16/12", averageChange: null },
    ]);
    expect((await products(app)).map(({ code, status }) => [code, status])).toEqual([
      ["L1", "listed"],
      ["L2", "listed"],
      ["L3", "discontinued"],
      ["L4", "listed"],
      ["L5", "listed"],
    ]);
    const changes = await app.db.selectFrom("list_price_change").select(["before_e4", "now_e4"]).execute();
    expect(changes).toHaveLength(4 + 5);
  });

  it("RF-VE-10: a code taken off by hand does not come back with the next list, which brings it again", async () => {
    parsers.push(testParser("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", first));
    await app.db.updateTable("product_barcode").set({ is_removed: 1 }).execute();
    app.setNow("2026-12-17T15:00:00.000Z");
    await app.importSheet(sheetOf("erpa", [["L1", "Llave acética 13 mm", 110, "7790001"]]));
    expect(await app.db.selectFrom("product_barcode").select(["code", "is_removed"]).execute()).toEqual([
      { code: "7790001", is_removed: 1 },
    ]);
  });

  it("RF-LP-07: a next list with no product of the previous one rose 0 % on average", async () => {
    parsers.push(testParser("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", first));
    app.setNow("2026-12-17T15:00:00.000Z");
    await app.importSheet(sheetOf("erpa", [["Z1", "Otro", 10]]));
    expect((await listed(app)).lastImport).toMatchObject({ newCount: 1, goneCount: 3, averageChange: 0 });
  });

  it("RNF-30: a sheet that unpacks past the limits answers 422 and nothing is kept", async () => {
    const app = await listsApp();
    const { file } = (await (await app.upload(zipBomb())).json()) as { file: string };
    const response = await app.request(
      "/api/lists/import",
      postJson({ file, fileName: "x.xlsx", isWithVat: null }),
    );
    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({ code: "sheet_unreadable" });
    expect(await app.db.selectFrom("supplier_sheet").select("id").execute()).toEqual([]);
    expect(await app.db.selectFrom("anomaly").select("id").execute()).toEqual([]);
  });
});
