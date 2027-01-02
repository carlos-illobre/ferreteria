// The anomalies of an import and the VAT question (CU-04 step 3, RF-LP-06, RF-AN-03).
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ImportAnswer, ListsData } from "@shared/lists/types";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import { shownEntries } from "@backend/app/shownEntryFixtures";
import { realTime } from "@backend/app/sureClockFixtures";
import type { ShippedRecipe } from "./shippedRecipes";
import {
  firstRows as first,
  listed,
  listsApp,
  postJson,
  sheetOf,
  testRecipe,
  type ListsApp,
  type TestRow,
} from "./testLists";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("./shippedRecipes", () => ({ shippedRecipes }));

afterEach(() => {
  shippedRecipes.splice(0);
  vi.restoreAllMocks();
});

const anomalies = ({ db }: ListsApp) =>
  db.selectFrom("anomaly").select(["type", "subject", "closed_at"]).execute();

// Each test reads its sheets as the server does, each in a process of its own (readBook, RNF-30): slower than the
// default 5 s under a loaded machine.
const reading = { timeout: 20_000 };

describe("anomalies of an import (CU-04, RF-AN-03)", reading, () => {
  it("CU-04: a supplier whose prices rose on average more than the threshold (15 %)", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", first));
    await app.importSheet(sheetOf("erpa", [["L1", "Llave acética 13 mm", 114], ...first.slice(1)]));
    expect(await anomalies(app)).toEqual([]);
    // More than half again is asked about first (RF-LP-21).
    await app.importSheet(
      sheetOf("erpa", [
        ["L1", "Llave acética 13 mm", 165],
        ["L2", "Pinza universal", 260],
        ["L3", "Sierra copa", 300],
      ]),
    );
    expect(await anomalies(app)).toEqual([{ type: "costRise", subject: "ERPA", closed_at: null }]);
    // RF-AN-01: as Anomalías shows it.
    expect((await shownAnomalies(app))[0]?.what).toMatch(/^ERPA · sube \d+ % en promedio$/);
  });

  it("RF-AN-03: more unread rows than the threshold (5 %)", async () => {
    const time = realTime();
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    const many: TestRow[] = Array.from({ length: 19 }, (_, index) => [`C${index}`, "Clavo", 10]);
    await app.importSheet([...sheetOf("erpa", many), ["título", "", ""]]);
    expect(await anomalies(app)).toEqual([]);
    time.pass(24);
    app.setNow("2026-12-17T15:00:00.000Z");
    await app.importSheet([...sheetOf("erpa", many), ["título", "", ""], ["nota", "", ""]]);
    expect(await anomalies(app)).toEqual([{ type: "unreadRows", subject: "ERPA", closed_at: null }]);
    expect((await shownAnomalies(app))[0]?.what).toBe("ERPA · 2 de 21 filas");
    expect((await listed(app)).lastImport?.unreadCount).toBe(2);
  });
});

describe("whether the prices include VAT (CU-04 step 3, RF-LP-06)", reading, () => {
  const sent = (app: ListsApp, isWithVat?: boolean, other: string[][] = []): Promise<ImportAnswer> =>
    app.importSheet([...sheetOf("ixnova", first), ...other], {
      fileName: "IXNOVA 49.csv",
      ...(isWithVat === undefined ? {} : { isWithVat }),
    });

  it("RF-LP-06: a supplier's first list always asks it; the next ones take that answer, without asking", async () => {
    shippedRecipes.push(testRecipe("ixnova", "IXNOVA", null));
    const time = realTime();
    const app = await listsApp();
    const answer = await sent(app, true);
    expect(answer.kind === "imported" && answer.list.vat).toEqual({
      label: "Con IVA",
      source: "respondido al importar",
    });
    expect((await app.db.selectFrom("product").select("is_list_with_vat").execute())[0]).toEqual({
      is_list_with_vat: 1,
    });
    time.pass(4 * 24);
    app.setNow("2026-12-20T15:00:00.000Z");
    const next = await sent(app, undefined, [[""]]);
    expect(next.kind === "imported" && next.list.vat).toEqual({
      label: "Con IVA",
      source: "la respuesta anterior de este formato",
    });
    expect(await anomalies(app)).toEqual([]);
  });

  it("RF-LP-06: answered wrong, it is corrected from Planillas: the products, the sheet, the import and the next ones", async () => {
    shippedRecipes.push(testRecipe("ixnova", "IXNOVA", null));
    const app = await listsApp();
    const answer = await sent(app, false);
    const sheetId = answer.kind === "imported" ? answer.list.sheetId : "";
    const change = (body: object): Promise<Response> => app.request("/api/lists/vat", postJson(body));
    const data = (await (await change({ sheetId, isWithVat: true })).json()) as ListsData;
    expect(data.lists[0]?.vat).toEqual({ label: "Con IVA", source: "respondido al importar" });
    expect(await app.db.selectFrom("product").select("is_list_with_vat").distinct().execute()).toEqual([
      { is_list_with_vat: 1 },
    ]);
    expect(await app.db.selectFrom("list_import").select("is_with_vat").execute()).toEqual([
      { is_with_vat: 1 },
    ]);
    expect(await anomalies(app)).toEqual([{ type: "vatAnswerChanged", subject: "IXNOVA", closed_at: null }]);
    // RF-AN-01: as Anomalías shows it.
    expect((await shownAnomalies(app))[0]?.detail).toMatchObject({
      type: "compare",
      expected: ["Antes", expect.any(String)],
    });
    const [entry] = (await shownEntries(app.db)).slice(-1);
    expect(entry).toMatchObject({
      type: "lists.vatChanged",
      changes: [{ table: "parser_vat", fields: { is_with_vat: [0, 1] } }],
    });
    // The same again changes nothing; of a sheet that is gone, nothing either.
    const { catalog } = await app.db
      .selectFrom("counter")
      .select("value as catalog")
      .where("name", "=", "catalog")
      .executeTakeFirstOrThrow();
    expect((await change({ sheetId, isWithVat: true })).status).toBe(200);
    expect(
      await app.db.selectFrom("counter").select("value").where("name", "=", "catalog").execute(),
    ).toEqual([{ value: catalog }]);
    expect((await change({ sheetId: "otra", isWithVat: true })).status).toBe(404);
    // Of a format nobody knows any more, only its list.
    await app.db.updateTable("supplier_sheet").set({ parser_id: null }).execute();
    expect(
      ((await (await change({ sheetId, isWithVat: false })).json()) as ListsData).lists[0]?.vat,
    ).toMatchObject({
      label: "Sin IVA",
    });
  });
});
