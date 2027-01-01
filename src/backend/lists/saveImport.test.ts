// The anomalies of an import and the VAT question (CU-04 step 3, RF-LP-06, RF-AN-03).
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ImportAnswer } from "@shared/lists/types";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import { realTime } from "@backend/app/sureClockFixtures";
import type { ParserContract } from "./parserContract";
import {
  firstRows as first,
  listed,
  listsApp,
  sheetOf,
  testParser,
  type ListsApp,
  type TestRow,
} from "./testLists";

const { parsers } = vi.hoisted(() => ({ parsers: [] as ParserContract[] }));
vi.mock("./parsers", () => ({ parsers }));

afterEach(() => {
  parsers.splice(0);
  vi.restoreAllMocks();
});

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

describe("anomalies of an import (CU-04, RF-AN-03)", reading, () => {
  it("CU-04: a supplier whose prices rose on average more than the threshold (15 %)", async () => {
    parsers.push(testParser("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", first));
    await app.importSheet(sheetOf("erpa", [["L1", "Llave", 114], ...first.slice(1)]));
    expect(await anomalies(app)).toEqual([]);
    await app.importSheet(sheetOf("erpa", [["L1", "Llave", 200], ...first.slice(1)]));
    expect(await anomalies(app)).toEqual([{ type: "costRise", subject: "ERPA", closed_at: null }]);
    // RF-AN-01: as Anomalías shows it.
    expect((await shownAnomalies(app))[0]?.what).toMatch(/^ERPA · sube \d+ % en promedio$/);
  });

  it("RF-AN-03: more unread rows than the threshold (5 %)", async () => {
    const time = realTime();
    parsers.push(testParser("erpa", "ERPA"));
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

describe("the VAT rate of a product (RF-LP-06)", reading, () => {
  it("RF-LP-06 ADR-0039 §2: a list that changes it keeps the one before, also with the same price; one that does not, nothing", async () => {
    parsers.push(testParser("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", first));
    const changes = () => app.db.selectFrom("vat_rate_change").select(["product_id", "before_e2"]).execute();
    await app.importSheet(sheetOf("erpa", first));
    expect(await changes()).toEqual([]);
    const { id } = await app.db
      .selectFrom("product")
      .select("id")
      .where("code", "=", "L1")
      .executeTakeFirstOrThrow();
    // As if the list in force had said another one.
    await app.db.updateTable("product").set({ vat_rate_e2: 1050 }).where("id", "=", id).execute();
    await app.importSheet(sheetOf("erpa", first));
    expect(await changes()).toEqual([{ product_id: id, before_e2: 1050 }]);
  });

  // A list with no column for it: «null».
  const silent = (parser: ParserContract): ParserContract => ({
    ...parser,
    parse: (...given) => {
      const list = parser.parse(...given);
      return { ...list, products: list.products.map((product) => ({ ...product, vatRateE2: null })) };
    },
  });
  const ratesOf = ({ db }: ListsApp) =>
    db.selectFrom("product").select(["vat_rate_e2", "is_vat_general"]).distinct().execute();

  it("RF-LP-05 RF-PR-16: what the list does not say takes Administración's; what it says, wins", async () => {
    parsers.push(silent(testParser("erpa", "ERPA")), testParser("said", "ERPA"));
    const app = await listsApp();
    await app.db
      .insertInto("param")
      .values({ id: "vat", value_e4: 105_000, updated_at: "2026-12-16T12:00:00.000Z" })
      .execute();
    await app.importSheet(sheetOf("erpa", first));
    expect(await ratesOf(app)).toEqual([{ vat_rate_e2: 1050, is_vat_general: 1 }]);
    await app.importSheet(sheetOf("said", first));
    expect(await ratesOf(app)).toEqual([{ vat_rate_e2: 2100, is_vat_general: 0 }]);
    const kept = await app.db
      .selectFrom("vat_rate_change")
      .select(["before_e2", "was_vat_general"])
      .distinct()
      .execute();
    expect(kept).toEqual([{ before_e2: 1050, was_vat_general: 1 }]);
  });
});

describe("the VAT question (CU-04 step 3, RF-LP-06)", reading, () => {
  const ask = (app: ListsApp, isWithVat: boolean | null): Promise<ImportAnswer> =>
    app.importSheet(sheetOf("ixnova", first), { fileName: "IXNOVA 49.csv", isWithVat });

  it("RF-LP-06: a parser that does not know it asks first, with a few rows; nothing is imported yet", async () => {
    parsers.push(testParser("ixnova", "IXNOVA", null));
    const app = await listsApp();
    const answer = await ask(app, null);
    expect(answer).toMatchObject({
      kind: "vat",
      question: {
        supplier: "IXNOVA",
        file: "IXNOVA 49.csv",
        readCount: 3,
        previousHasVat: null,
        previousNote: "Primera lista de este formato: elegí la respuesta.",
        sample: [
          ["L1", "Llave acética 13 mm · $ 100"],
          ["L2", "Pinza universal · $ 200"],
          ["L3", "Sierra copa · $ 300"],
        ],
      },
    });
    expect(await products(app)).toEqual([]);
  });

  it("RF-LP-06 CU-16: its rows' prices rounded to the peso, as every screen writes money", async () => {
    parsers.push(testParser("ixnova", "IXNOVA", null));
    const app = await listsApp();
    const rows: TestRow[] = [
      ["L1", "Cemento de contacto", 2840.1],
      ["L2", "Disco de corte", 1462.5],
    ];
    const answer = await app.importSheet(sheetOf("ixnova", rows), {
      fileName: "IXNOVA 49.csv",
      isWithVat: null,
    });
    expect(answer.kind === "vat" && answer.question.sample).toEqual([
      ["L1", "Cemento de contacto · $ 2.840"],
      ["L2", "Disco de corte · $ 1.463"],
    ]);
  });

  it("RF-LP-06: answered, it imports; the next list comes marked with that answer", async () => {
    const time = realTime();
    parsers.push(testParser("ixnova", "IXNOVA", null));
    const app = await listsApp();
    const answer = await ask(app, true);
    expect(answer.kind === "imported" && answer.list.vat).toEqual({
      label: "Con IVA",
      source: "respondido al importar",
    });
    expect((await app.db.selectFrom("product").select("is_list_with_vat").execute())[0]).toEqual({
      is_list_with_vat: 1,
    });
    time.pass(4 * 24);
    app.setNow("2026-12-20T15:00:00.000Z");
    expect(await ask(app, null)).toMatchObject({
      question: { previousHasVat: true, previousNote: "Marcado: lo que respondiste el 16/12." },
    });
    await ask(app, true);
    expect(await anomalies(app)).toEqual([]);
  });

  it("RF-LP-06: a different answer from the previous one opens an anomaly", async () => {
    parsers.push(testParser("ixnova", "IXNOVA", null));
    const app = await listsApp();
    await ask(app, false);
    await ask(app, true);
    expect(await anomalies(app)).toEqual([{ type: "vatAnswerChanged", subject: "IXNOVA", closed_at: null }]);
    // RF-AN-01: as Anomalías shows it.
    expect((await shownAnomalies(app))[0]?.detail).toMatchObject({
      type: "compare",
      expected: ["Antes", expect.any(String)],
    });
  });
});
