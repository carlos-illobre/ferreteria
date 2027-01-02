// CU-04 RF-LP-02 RF-LP-20 RF-LP-21 ADR-0067 §7: what a person decides of a sheet on its way besides answering: an older one, one read by the old
// reader, the recipe written again, and a product that stays with its price of before.
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SheetPath } from "@shared/lists/sheetPathTypes";
import type { ImportAnswer } from "@shared/lists/types";
import type { ShippedRecipe } from "../shippedRecipes";
import { listed, listsApp, postJson, sheetOf, testRecipe, type ListsApp, type TestRow } from "../testLists";
import { pathNow, questionOf, say, sayAll, sayAs, sendSheet, unknownRows, until } from "./pathFixtures";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("../shippedRecipes", () => ({ shippedRecipes }));

beforeEach(() => void vi.stubEnv("AI_READER", "invented"));
afterEach(() => {
  vi.unstubAllEnvs();
  shippedRecipes.splice(0);
});

const reading = { timeout: 60_000 };
const list = (change: (price: number, at: number) => number = (price) => price): TestRow[] =>
  Array.from({ length: 12 }, (_, at): TestRow => [
    `L${at}`,
    `Artículo ${at}`,
    change(100 + ((at * 37) % 90) * 3, at),
  ]);
const pathOf = (answer: ImportAnswer): SheetPath => {
  if (answer.kind !== "received") throw new Error(`It was ${answer.kind}.`);
  return answer.path;
};
const decide = async (app: ListsApp, sheetId: string, decision: string): Promise<SheetPath> =>
  (await app.request("/api/lists/decide", postJson({ sheetId, decision }))).json() as Promise<SheetPath>;
const priceOf = async ({ db }: ListsApp, code: string) =>
  db
    .selectFrom("product")
    .select(["list_price_e4", "is_price_kept"])
    .where("code", "=", code)
    .executeTakeFirstOrThrow();

const withList = async (): Promise<ListsApp> => {
  shippedRecipes.push(testRecipe("erpa", "ERPA"));
  const app = await listsApp();
  expect((await app.importSheet(sheetOf("erpa", list()), { fileName: "ERPA 14-12-2026.csv" })).kind).toBe(
    "imported",
  );
  app.setNow("2026-12-17T15:00:00.000Z");
  return app;
};

describe("one that is older (RF-LP-20)", reading, () => {
  it("RF-LP-20: it waits with both dates; only somebody may import it all the same", async () => {
    const app = await withList();
    const older = await app.importSheet(
      sheetOf(
        "erpa",
        list((price) => price - 1),
      ),
      { fileName: "ERPA 1-12-2026.csv" },
    );
    const { sheetId, step } = pathOf(older);
    expect(step).toMatchObject({
      kind: "older",
      older: { uploaded: { day: "01/12/2026" }, inForce: { day: "14/12/2026" } },
    });
    expect((await listed(app)).unfinished[0]).toMatchObject({ text: "Es más vieja que la lista vigente." });
    expect((await priceOf(app, "L0")).list_price_e4).toBe(1_000_000);
    expect((await decide(app, sheetId, "import")).step.kind).toBe("question");
    expect((await say(app, sheetId, "Sí, es la nueva")).step.kind).toBe("imported");
    expect((await priceOf(app, "L0")).list_price_e4).toBe(990_000);
  });

  it("RF-LP-20: one that was in force before and was replaced is old too, whatever its name", async () => {
    const app = await withList();
    await app.importSheet(
      sheetOf(
        "erpa",
        list((price) => price + 1),
      ),
      { fileName: "lista.csv" },
    );
    app.setNow("2026-12-18T15:00:00.000Z");
    const again = await app.importSheet(sheetOf("erpa", list()), { fileName: "otra.csv" });
    expect(pathOf(again).step.kind).toBe("older");
  });
});

describe("a product nobody can tell the price of (RF-LP-21)", reading, () => {
  it("RF-LP-21: it stays with its price of before, «sin actualizar», until a list says it", async () => {
    const app = await withList();
    const rows = list().map((row, at) => (at === 3 ? [row[0], row[1], "consultar"] : row)) as TestRow[];
    const { sheetId, step } = pathOf(await app.importSheet(sheetOf("erpa", rows)));
    expect(step).toMatchObject({
      question: { ask: "¿Cuánto cuesta este producto según la planilla?", turn: null },
    });
    const done = await say(app, sheetId, { kind: "other", text: "No figura" });
    expect(done.step).toMatchObject({
      kind: "imported",
      result: { kept: [{ code: "L3", name: "Artículo 3" }] },
    });
    expect(await priceOf(app, "L3")).toEqual({
      list_price_e4: list()[3]?.[2] ? Number(list()[3]?.[2]) * 10_000 : 0,
      is_price_kept: 1,
    });
    app.setNow("2026-12-18T15:00:00.000Z");
    await app.importSheet(
      sheetOf(
        "erpa",
        list((price) => price + 1),
      ),
    );
    expect((await priceOf(app, "L3")).is_price_kept).toBe(0);
  });

  it("RF-LP-21: a cell pointed at is taken as it is; one of another row, or that is not there, is no answer", async () => {
    const app = await withList();
    const rows = list().map((row, at) =>
      at === 3 ? [row[0], row[1], "consultar", 55] : row,
    ) as never as TestRow[];
    const { sheetId } = pathOf(await app.importSheet(sheetOf("erpa", rows)));
    const { id: questionId } = await questionOf(app, sheetId);
    const cell = { kind: "cell" as const, tab: "Sheet1", row: 5, column: 3 };
    for (const wrong of [
      { ...cell, row: 6 },
      { ...cell, column: 9 },
      { ...cell, tab: "Otra" },
    ])
      expect((await sayAs(app, { sheetId, questionId, answer: wrong })).status).toBe(400);
    expect((await say(app, sheetId, cell)).step.kind).toBe("imported");
    expect((await priceOf(app, "L3")).list_price_e4).toBe(550_000);
  });
});

describe("the recipe (RF-LP-02)", reading, () => {
  it("ADR-0067 §6: without the key, «Importar con el lector de antes», with the questions of any first list", async () => {
    vi.stubEnv("AI_READER", "");
    const app = await listsApp();
    const file = "Lista 3GE 26-08-26.xlsx";
    const answer = await app.importFile(readFileSync(`docs/analisis/muestras/${file}`), { fileName: file });
    const { sheetId, step } = pathOf(answer);
    expect(step).toMatchObject({ kind: "noKey", canUseReader: true });
    expect((await decide(app, sheetId, "reader")).step.kind).toBe("question");
    const done = await app.goOn(await pathNow(app, sheetId), { isWithVat: true });
    expect(done).toMatchObject({ kind: "imported", list: { supplier: "3GE" } });
    expect(await app.db.selectFrom("list_recipe").select("id").execute()).toEqual([]);
  });

  it("RF-LP-02: «Rehacer la receta» works over a copy: the list and its recipe stay until the new one reads it all", async () => {
    const app = await listsApp();
    const { sheetId } = await sendSheet(app, unknownRows());
    await say(app, sheetId, "Gremio");
    await vi.waitFor(
      async () => expect((await questionOf(app, sheetId)).ask).toContain("proveedor es"),
      20_000,
    );
    await say(app, sheetId, "Sur");
    await sayAll(app, sheetId);
    const redo = (sent: string) => app.request("/api/lists/redoRecipe", postJson({ sheetId: sent }));
    expect((await redo("otra")).status).toBe(404);
    const again = (await (await redo(sheetId)).json()) as SheetPath;
    expect(again).toMatchObject({ supplier: "Sur", step: { kind: "queued", isFirstTime: false } });
    await until(app, again.sheetId, "question");
    expect((await listed(app)).lists.find((one) => one.sheetId === sheetId)).toBeDefined();
    await say(app, again.sheetId, "Gremio");
    await vi.waitFor(
      async () => expect((await questionOf(app, again.sheetId)).ask).toContain("Cuánto cuesta"),
      20_000,
    );
    expect((await sayAll(app, again.sheetId)).step.kind).toBe("imported");
    const recipes = await app.db
      .selectFrom("list_recipe")
      .select(["version", "state"])
      .orderBy("version")
      .execute();
    expect(recipes).toEqual([
      { version: 1, state: "previous" },
      { version: 2, state: "current" },
    ]);
  });
});
