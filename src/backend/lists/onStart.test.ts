// At start (RF-LP-04, ADR-0025 §3 and §5): the pending sheets are tried again with the parsers deployed now, and the
// sheet files no sheet names are deleted.
import { readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ListsData } from "@shared/lists/types";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import { onStart } from "./onStart";
import type { ParserContract } from "./parserContract";
import { csvOf, listsApp, sheetOf, testParser, type ListsApp, type TestRow } from "./testLists";

const { parsers } = vi.hoisted(() => ({ parsers: [] as ParserContract[] }));
vi.mock("./parsers", () => ({ parsers }));

afterEach(() => void parsers.splice(0));

const rows: TestRow[] = [
  ["B1", "Bulón 1/4", 10],
  ["B2", "Bulón 3/8", 20],
];

// The deploy, the next day.
const started = async (app: ListsApp): Promise<ListsData> => {
  const next = "2026-12-17T15:00:00.000Z";
  app.setNow(next);
  await onStart({ db: app.db, filesDir: app.filesDir, clock: () => new Date(next) });
  return (await app.request("/api/lists/lists")).json() as Promise<ListsData>;
};
const anomalies = (app: ListsApp) => app.db.selectFrom("anomaly").select(["type", "closed_at"]).execute();

// A file no parser knows yet, kept pending; its parser asked when isAsked.
const pendingApp = async (isAsked = false): Promise<ListsApp> => {
  const app = await listsApp();
  await app.importSheet(sheetOf("bulonera", rows), { fileName: "Precios Bulonera.csv" });
  if (isAsked)
    await app.db
      .updateTable("supplier_sheet")
      .set({ parser_requested_at: "2026-12-16T15:00:00.000Z", parser_request_state: "waiting" })
      .execute();
  return app;
};

describe("pending sheets at start (RF-LP-04)", () => {
  it("RF-LP-04: the parser asked for imports it by itself; its anomaly closes and Planillas shows it imported", async () => {
    const app = await pendingApp(true);
    parsers.push(testParser("bulonera", "Bulonera", false));
    const data = await started(app);
    expect(data.lists).toEqual([
      expect.objectContaining({
        supplier: "Bulonera",
        file: "Precios Bulonera.csv",
        state: "new",
        productCount: 2,
        vat: { label: "Sin IVA", source: "lo dice la planilla" },
        parserRequest: { on: "16/12", state: "imported" },
      }),
    ]);
    expect(await anomalies(app)).toEqual([
      { type: "sheetWithoutParser", closed_at: "2026-12-17T15:00:00.000Z" },
    ]);
    expect(data.lastImport).toMatchObject({ supplier: "Bulonera", newCount: 2 });
  });

  it.each([
    ["RF-LP-04, RF-LP-06: the previous answer of the format is taken (con IVA)", 1 as const, "Con IVA"],
    ["RF-LP-04, RF-LP-06: the previous answer of the format is taken (sin IVA)", 0 as const, "Sin IVA"],
  ])("%s", async (_, previous, label) => {
    const app = await pendingApp();
    parsers.push(testParser("bulonera", "Bulonera", null));
    await app.db
      .insertInto("parser_vat")
      .values({ parser_id: "bulonera", is_with_vat: previous, answered_at: "2026-12-01T15:00:00.000Z" })
      .execute();
    const [list] = (await started(app)).lists;
    expect(list?.vat).toEqual({ label, source: "la respuesta anterior de este formato" });
    expect(list?.parserRequest).toBeUndefined();
  });

  it("RF-LP-04: with no parser for it yet, it stays pending and its anomaly open", async () => {
    const app = await pendingApp();
    parsers.push(testParser("erpa", "ERPA"));
    expect((await started(app)).lists).toMatchObject([{ state: "pending" }]);
    expect(await anomalies(app)).toEqual([{ type: "sheetWithoutParser", closed_at: null }]);
  });

  it("CU-04: recognised now by two parsers, it is rejected with its anomaly", async () => {
    const app = await pendingApp();
    parsers.push(testParser("bulonera", "Bulonera"), { ...testParser("bulonera", "Otro"), id: "otro" });
    expect((await started(app)).lists).toMatchObject([{ state: "rejected" }]);
    expect((await anomalies(app)).map(({ type }) => type)).toEqual(["sheetWithoutParser", "sheetTwoParsers"]);
    // RF-AN-01: Anomalías shows what the file has.
    expect(
      (await shownAnomalies(app)).find(({ title }) => title === "Dos lectores reconocen la planilla"),
    ).toMatchObject({
      detail: {
        type: "parser",
        facts: [
          ["Hojas", "1"],
          ["Filas", expect.any(String)],
        ],
      },
    });
  });
});

describe("sheet files at start (ADR-0025 §5)", () => {
  it("RF-LP-18: a sheet file no sheet names is deleted; the named ones and other files stay", async () => {
    const app = await pendingApp();
    const [named] = readdirSync(app.filesDir);
    const unanswered = (await (await app.upload(csvOf([["otra", "lista"]]))).json()) as { file: string };
    const photo = `${"b".repeat(64)}.webp`;
    writeFileSync(join(app.filesDir, photo), "photo");
    await started(app);
    expect(readdirSync(app.filesDir).sort()).toEqual([named, photo].sort());
    expect(readdirSync(app.filesDir)).not.toContain(unanswered.file);
  });
});
