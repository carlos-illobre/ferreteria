// CU-04 RF-LP-02 RF-LP-06 RF-LP-20 RF-LP-21 ADR-0067 §5 §7: the steps of a known format that does not go on: what it needs written again, what nobody
// understands, what a person refuses, and the VAT nobody said.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as apart from "../apart/readApart";
import { workbook, type Cells } from "../settle/askingFixtures";
import type { ImportAnswer } from "@shared/lists/types";
import type { ShippedRecipe } from "../shippedRecipes";
import { listsApp, postJson, sheetOf, testRecipe, type ListsApp, type TestRow } from "../testLists";
import { pathNow, pathOf, questionOf, say, sayAs, sendSheet, unknownRows, until } from "./pathFixtures";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("../shippedRecipes", () => ({ shippedRecipes }));

beforeEach(() => void vi.stubEnv("AI_READER", "invented"));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  shippedRecipes.splice(0);
});

const reading = { timeout: 60_000 };
const xlsx = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const list = (length = 12): TestRow[] =>
  Array.from({ length }, (_, at): TestRow => [`L${at}`, `Artículo ${at}`, 100 + ((at * 37) % 90) * 3]);

const withList = async (isWithVat: boolean | null = false): Promise<ListsApp> => {
  shippedRecipes.push(testRecipe("erpa", "ERPA", isWithVat));
  const app = await listsApp();
  expect((await app.importSheet(sheetOf("erpa", list()))).kind).toBe("imported");
  app.setNow("2026-12-17T15:00:00.000Z");
  return app;
};

describe("a known format that does not go on", reading, () => {
  it("RF-LP-21: something a person says it needs has its recipe written again, told of it; the one in force is still used", async () => {
    const app = await withList();
    const more = [...sheetOf("erpa", list()), ["", "Taladro", 500]];
    const { sheetId, step } = pathOf(await app.importSheet(more));
    expect(step).toMatchObject({ question: { ask: "¿Estas filas son productos?" } });
    expect((await say(app, sheetId, "Sí, son productos")).step).toEqual({
      kind: "queued",
      isFirstTime: false,
    });
    const { work } = await app.db
      .selectFrom("sheet_path")
      .select("work")
      .where("sheet_id", "=", sheetId)
      .executeTakeFirstOrThrow();
    expect(JSON.parse(work)).toMatchObject({
      ...{ redoOf: "erpa", supplier: "ERPA", rulings: [] },
      told: [{ asked: "¿Estas filas son productos?", answered: "Sí, son productos" }],
    });
    const recipes = await app.db.selectFrom("list_recipe").select(["version", "state"]).execute();
    expect(recipes).toEqual([{ version: 1, state: "current" }]);
  });

  it("RF-LP-21: too many things nobody understands, and the prices stay", async () => {
    const app = await withList();
    const sheets: Record<string, Cells> = { Lista: sheetOf("erpa", list()) };
    for (let at = 0; at < 11; at += 1) sheets[`Otra ${at}`] = [["B1", "Taladro", 50]];
    const many = await app.importFile(workbook(sheets), { type: xlsx });
    expect(pathOf(many).step).toMatchObject({
      kind: "failed",
      why: expect.stringContaining("no entendemos"),
    });
  });

  it("RF-LP-20: «falta una parte de la lista» keeps the one in force", async () => {
    const app = await withList();
    const { file } = (await (
      await app.upload(workbook({ Lista: sheetOf("erpa", list(6)) }), xlsx)
    ).json()) as { file: string };
    const sent = await app.request("/api/lists/import", postJson({ file, fileName: "media.xlsx" }));
    const { sheetId } = pathOf((await sent.json()) as ImportAnswer);
    expect((await say(app, sheetId, "falta una parte")).step).toMatchObject({
      kind: "failed",
      why: "Alguien dijo que no es la lista entera, o que no es la nueva.",
    });
    expect(
      await app.db.selectFrom("product").select("id").where("status", "=", "listed").execute(),
    ).toHaveLength(12);
  });

  it("RF-LP-06: nobody said whether its prices include VAT: it asks", async () => {
    const app = await withList(null);
    await app.db.deleteFrom("parser_vat").execute();
    const next = list().map(([code, name, price]): TestRow => [code, name, price + 1]);
    const { sheetId, step } = pathOf(await app.importSheet(sheetOf("erpa", next)));
    expect(step).toMatchObject({ kind: "question" });
    expect((await say(app, sheetId, "Sí, con IVA")).step.kind).toBe("imported");
  });

  it("RNF-30: one that can not be shown can not be checked; and a draft that stops reading is written again", async () => {
    const app = await withList();
    const real = apart.readApart;
    const spy = vi.spyOn(apart, "readApart").mockResolvedValue({ kind: "hidden", sizes: [] });
    const hidden = pathOf(await app.importSheet(sheetOf("erpa", list(11))));
    expect(hidden.step).toMatchObject({ kind: "failed", why: expect.stringContaining("escondidas") });
    spy.mockImplementation(real);
    const { sheetId } = await sendSheet(app, unknownRows());
    await until(app, sheetId, "question");
    await say(app, sheetId, "Gremio");
    await vi.waitFor(
      async () => expect((await questionOf(app, sheetId)).ask).toContain("proveedor es"),
      20_000,
    );
    spy.mockResolvedValueOnce({ kind: "none", reader: null, fault: "No leyó.", sizes: [] });
    expect((await say(app, sheetId, "Sur")).step.kind).toBe("queued");
  });
});

describe("the questions of the path", reading, () => {
  it("RF-LP-03: the suppliers whose name is in the file's are offered; the one written is the one there is, whatever its capitals", async () => {
    const app = await withList();
    await app.db
      .insertInto("supplier")
      .values({ id: "sur", name: "Sur", created_at: "2026-12-16T12:00:00.000Z" })
      .execute();
    const { sheetId } = await sendSheet(app, unknownRows());
    await say(app, sheetId, "Gremio");
    await vi.waitFor(
      async () => expect((await questionOf(app, sheetId)).ask).toContain("proveedor es"),
      20_000,
    );
    expect((await questionOf(app, sheetId)).options).toMatchObject([
      { text: "Sur", note: "Ya tiene lista o productos" },
    ]);
    expect((await say(app, sheetId, { kind: "other", text: " SUR " })).supplier).toBe("Sur");
    // «Ninguno de estos» twice, of a price: the recipe is written again.
    const none = { kind: "other", text: "No está" } as const;
    await say(app, sheetId, none);
    expect((await say(app, sheetId, none)).step.kind).toBe("queued");
  });

  it("RF-LP-21: another product of the same question; one that is no number is the first", async () => {
    const app = await withList();
    const rows = list().map((row, at) =>
      at < 3 ? [row[0], row[1], "consultar", 55] : row,
    ) as never as TestRow[];
    const { sheetId } = pathOf(await app.importSheet(sheetOf("erpa", rows)));
    const nameOf = async (product: number): Promise<unknown> => (await pathNow(app, sheetId, product)).step;
    expect(await nameOf(1)).toMatchObject({ question: { product: { name: "Artículo 1" } } });
    expect(await nameOf(3)).toMatchObject({ question: { product: { name: "Artículo 0" } } });
    expect(await nameOf(NaN)).toMatchObject({ question: { product: { name: "Artículo 0" } } });
    // Without a title over it, its place.
    const { id: questionId } = await questionOf(app, sheetId);
    const cell = { kind: "cell" as const, tab: "Sheet1", row: 2, column: 3 };
    expect((await sayAs(app, { sheetId, questionId, answer: cell })).status).toBe(200);
  });
});
