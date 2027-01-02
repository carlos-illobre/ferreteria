// RF-LP-20 ADR-0067 §5: a list never takes the place of a newer one by itself: whatever its name says, while its recipe is written again, or when two come
// in at once; and the yes of a person to an older one is only for the list that was in force when they said it.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SheetPath } from "@shared/lists/sheetPathTypes";
import { started } from "../onStartFixtures";
import type { ShippedRecipe } from "../shippedRecipes";
import { csvOf, listsApp, postJson, sheetOf, testRecipe, type ListsApp, type TestRow } from "../testLists";
import { pathNow, pathOf, say } from "./pathFixtures";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("../shippedRecipes", () => ({ shippedRecipes }));

beforeEach(() => void shippedRecipes.push(testRecipe("erpa", "ERPA")));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  shippedRecipes.splice(0);
});

const list = (by: number): TestRow[] =>
  Array.from({ length: 12 }, (_, at): TestRow => [
    `L${at}`,
    `Artículo ${at}`,
    100 + ((at * 37) % 90) * 3 + by,
  ]);
const odd = (by: number): TestRow[] => [...list(by), ["", "Taladro", 500] as never];
const priceOf = async ({ db }: ListsApp): Promise<number> => {
  const { list_price_e4 } = await db
    .selectFrom("product")
    .select("list_price_e4")
    .where("code", "=", "L0")
    .executeTakeFirstOrThrow();
  return Number(list_price_e4) / 10_000;
};
const day = (at: number, hour = 12): string => `2026-12-${at}T${hour + 3}:00:00.000Z`;
const withList = async (): Promise<ListsApp> => {
  const app = await listsApp();
  expect((await app.importSheet(sheetOf("erpa", list(0)), { fileName: "ERPA 14-12-2026.csv" })).kind).toBe(
    "imported",
  );
  return app;
};
const decide = async (app: ListsApp, sheetId: string): Promise<SheetPath> =>
  (
    await app.request("/api/lists/decide", postJson({ sheetId, decision: "import" }))
  ).json() as Promise<SheetPath>;

describe("never over a newer one (RF-LP-20)", { timeout: 60_000 }, () => {
  it("RF-LP-20: two of the same day: the one that waited never takes the place of the corrected one", async () => {
    const app = await withList();
    app.setNow(day(17));
    const { sheetId } = pathOf(
      await app.importSheet(sheetOf("erpa", odd(1)), { fileName: "ERPA 15-12-2026.csv" }),
    );
    app.setNow(day(17, 13));
    await app.importSheet(sheetOf("erpa", list(2)), { fileName: "ERPA 15-12-2026 corregida.csv" });
    expect(await priceOf(app)).toBe(102);
    await started(app, day(20));
    expect((await pathNow(app, sheetId)).step.kind).toBe("older");
    expect(await priceOf(app)).toBe(102);
  });

  it("RF-LP-20: a later day in its name does not make it newer than one uploaded after it", async () => {
    const app = await withList();
    app.setNow(day(17));
    const { sheetId } = pathOf(
      await app.importSheet(sheetOf("erpa", odd(1)), { fileName: "ERPA 10-12-2027.csv" }),
    );
    app.setNow(day(17, 13));
    await app.importSheet(sheetOf("erpa", list(2)), { fileName: "ERPA 16-12-2026.csv" });
    await started(app, day(20));
    expect((await pathNow(app, sheetId)).step.kind).toBe("older");
  });

  it("RF-LP-20: one that was in force and was replaced is old, though its name says the same day", async () => {
    const app = await withList();
    app.setNow(day(17));
    await app.importSheet(sheetOf("erpa", list(1)), { fileName: "ERPA 14-12-2026 bis.csv" });
    app.setNow(day(18));
    const again = await app.importSheet(sheetOf("erpa", list(0)), { fileName: "ERPA 14-12-2026.csv" });
    expect(pathOf(again).step.kind).toBe("older");
  });

  it("RF-LP-02 RF-LP-20: a newer list that comes in while the recipe is written again stays", async () => {
    vi.stubEnv("AI_READER", "");
    const app = await withList();
    const current = await app.db.selectFrom("supplier_sheet").select("id").executeTakeFirstOrThrow();
    app.setNow(day(17));
    const redo = await app.request("/api/lists/redoRecipe", postJson({ sheetId: current.id }));
    const { sheetId } = (await redo.json()) as SheetPath;
    app.setNow(day(18));
    await app.importSheet(sheetOf("erpa", list(5)), { fileName: "ERPA 16-12-2026.csv" });
    // The recipe is there at last.
    const { recipe, second } = testRecipe("erpa", "ERPA");
    const { work } = await app.db
      .selectFrom("sheet_path")
      .select("work")
      .where("sheet_id", "=", sheetId)
      .executeTakeFirstOrThrow();
    const draft = JSON.stringify({ ...JSON.parse(work), draft: { recipe, second, model: "m" } });
    await app.db
      .updateTable("sheet_path")
      .set({ work: draft, step: "noKey" })
      .where("sheet_id", "=", sheetId)
      .execute();
    await started(app, day(20));
    expect((await pathNow(app, sheetId)).step.kind).toBe("older");
    expect(await priceOf(app)).toBe(105);
  });

  it("RF-LP-20: the yes to an older one is for the list in force then, not for one that came in later", async () => {
    const app = await withList();
    app.setNow(day(17));
    const { sheetId } = pathOf(
      await app.importSheet(sheetOf("erpa", odd(-1)), { fileName: "ERPA 1-12-2026.csv" }),
    );
    expect((await decide(app, sheetId)).step.kind).toBe("question");
    app.setNow(day(18));
    await app.importSheet(sheetOf("erpa", list(7)), { fileName: "ERPA 16-12-2026.csv" });
    expect((await say(app, sheetId, "títulos o notas")).step.kind).toBe("older");
    expect(await priceOf(app)).toBe(107);
  });

  it("RF-LP-20: two at once: the newer one stays, whichever ends first", async () => {
    for (const isOlderFirst of [true, false]) {
      const app = await withList();
      app.setNow(day(19));
      const send = async (rows: TestRow[], fileName: string): Promise<unknown> => {
        const { file } = (await (await app.upload(csvOf(sheetOf("erpa", rows)))).json()) as { file: string };
        return app.request("/api/lists/import", postJson({ file, fileName }));
      };
      const both = [() => send(list(3), "ERPA 15-12-2026.csv"), () => send(list(9), "ERPA 16-12-2026.csv")];
      await Promise.all((isOlderFirst ? both : both.reverse()).map((one) => one()));
      expect(await priceOf(app)).toBe(109);
    }
  });
});
