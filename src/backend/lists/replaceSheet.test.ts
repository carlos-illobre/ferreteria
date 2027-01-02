// The sheets Planillas keeps: only the last of each supplier, and the files no parser or two parsers take
// (RF-LP-02, RF-LP-18, CU-04 alternative flows).
import { afterEach, describe, expect, it, vi } from "vitest";
import { readdirSync } from "node:fs";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import { replaceSheet } from "./replaceSheet";
import type { ShippedRecipe } from "./shippedRecipes";
import {
  csvOf,
  firstRows as first,
  listed,
  listsApp,
  secondRows as second,
  sheetOf,
  testRecipe,
  type ListsApp,
} from "./testLists";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("./shippedRecipes", () => ({ shippedRecipes }));

afterEach(() => void shippedRecipes.splice(0));

const products = ({ db }: ListsApp) =>
  db
    .selectFrom("product")
    .select(["code", "status", "list_price_e4", "search_text", "catalog_version"])
    .orderBy("code")
    .execute();
const anomalies = ({ db }: ListsApp) =>
  db.selectFrom("anomaly").select(["type", "subject", "closed_at"]).execute();

// Each test reads its sheets as the server does, each in a process of its own (readBook, RNF-30): slower than the
// default 5 s under a loaded machine.
const reading = { timeout: 20_000 };

it("RF-LP-20: a sheet taken out while it was imported stops everything: no list is left without its sheet", async () => {
  const app = await listsApp();
  const sheet = { id: "no está", fileHash: "x", fileName: "x.csv" };
  const facts = { supplierId: "s", vat: { isWithVat: true, source: "sheet" }, now: new Date() };
  const replace = app.db.transaction().execute((trx) => replaceSheet(trx, sheet, facts as never));
  await expect(replace).rejects.toThrow("not there any more");
});

describe("only the last sheet of each supplier (RF-LP-18)", reading, () => {
  it("RF-LP-18: the new sheet replaces the previous one and its file; it downloads as uploaded", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", first));
    await app.importSheet(sheetOf("erpa", second));
    const [list] = (await listed(app)).lists;
    expect(await app.db.selectFrom("supplier_sheet").select("id").execute()).toHaveLength(1);
    expect(readdirSync(app.filesDir)).toHaveLength(1);
    const download = await app.request(list?.fileUrl ?? "");
    expect(new Uint8Array(await download.arrayBuffer())).toEqual(csvOf(sheetOf("erpa", second)));
  });

  it("RF-LP-18: the same file imported again keeps its file", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", first));
    await app.importSheet(sheetOf("erpa", first));
    expect(readdirSync(app.filesDir)).toHaveLength(1);
  });

  it("RF-LP-18, RF-CF-07: a new sheet replaces one in force that lost its file, and keeps its own", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", first));
    await app.db.updateTable("supplier_sheet").set({ file_hash: null }).execute();
    await app.importSheet(sheetOf("erpa", second));
    const [list] = (await listed(app)).lists;
    expect(await app.db.selectFrom("supplier_sheet").select("id").execute()).toHaveLength(1);
    const download = await app.request(list?.fileUrl ?? "");
    expect(new Uint8Array(await download.arrayBuffer())).toEqual(csvOf(sheetOf("erpa", second)));
  });
});

describe("files no parser can take (CU-04 alternative flows)", reading, () => {
  it("RF-LP-02: no parser recognises it: pending, with its anomaly", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    const answer = await app.importSheet(sheetOf("otro", first), { fileName: "precios.csv" });
    expect(answer).toMatchObject({
      kind: "received",
      // Nobody loaded the key of the AI that would learn it.
      path: { supplier: null, file: "precios.csv", step: { kind: "noKey", canUseReader: false } },
    });
    expect((await listed(app)).lists).toMatchObject([{ state: "pending", vat: null, productCount: 0 }]);
    expect(await anomalies(app)).toEqual([
      { type: "sheetWithoutParser", subject: "precios.csv", closed_at: null },
    ]);
    // RF-AN-01: Anomalías shows what the file has.
    expect((await shownAnomalies(app))[0]).toMatchObject({
      detail: {
        type: "parser",
        facts: [
          ["Hojas", "1"],
          ["Filas", expect.any(String)],
        ],
      },
    });
    expect(await products(app)).toEqual([]);
  });

  it("RF-LP-02: one of a known format without a product that can be read is pending too", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    expect(await app.importSheet(sheetOf("erpa", []))).toMatchObject({
      ...{ kind: "received", path: { step: { kind: "noKey" } } },
    });
  });

  it("CU-04: two parsers recognise it: rejected, not imported, with its anomaly", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"), { ...testRecipe("erpa", "3GE"), formatId: "3ge" });
    const app = await listsApp();
    const answer = await app.importSheet(sheetOf("erpa", first), { fileName: "dudosa.csv" });
    expect(answer).toMatchObject({ kind: "received", path: { step: { kind: "failed" } } });
    expect((await listed(app)).lists).toMatchObject([{ state: "rejected", file: "dudosa.csv" }]);
    expect(await anomalies(app)).toEqual([
      { type: "sheetTwoParsers", subject: "dudosa.csv", closed_at: null },
    ]);
    expect((await shownAnomalies(app))[0]).toMatchObject({
      detail: {
        type: "parser",
        facts: [
          ["Hojas", "1"],
          ["Filas", expect.any(String)],
        ],
      },
    });
    expect(await products(app)).toEqual([]);
  });

  it("RF-LP-04: a file whose parser was asked shows the request", async () => {
    const app = await listsApp();
    await app.importSheet(sheetOf("otro", first));
    await app.db
      .updateTable("supplier_sheet")
      .set({ parser_requested_at: "2026-12-11T13:00:00.000Z", parser_request_state: "waiting" })
      .execute();
    expect((await listed(app)).lists[0]?.parserRequest).toEqual({ on: "11/12", state: "waiting" });
  });
});
