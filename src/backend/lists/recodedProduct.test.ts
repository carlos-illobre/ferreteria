// RF-LP-09 RF-LP-21: a product the supplier gave another code goes on being the same one, with its stock, once somebody says so.
import { afterEach, expect, it, vi } from "vitest";
import { pathOf, say } from "./path/pathFixtures";
import type { ShippedRecipe } from "./shippedRecipes";
import { firstRows, listsApp, sheetOf, testRecipe, type ListsApp, type TestRow } from "./testLists";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("./shippedRecipes", () => ({ shippedRecipes }));
afterEach(() => void shippedRecipes.splice(0));

const recoded = firstRows.map((row, at): TestRow => (at ? row : ["NUEVO-1", row[1], row[2]]));
const stocked = async (): Promise<ListsApp> => {
  shippedRecipes.push(testRecipe("erpa", "ERPA"));
  const app = await listsApp();
  await app.importSheet(sheetOf("erpa", firstRows));
  await app.db.updateTable("product").set({ stock_milli: 7000 }).where("code", "=", "L1").execute();
  return app;
};
const shelf = ({ db }: ListsApp) =>
  db.selectFrom("product").select(["code", "stock_milli", "status"]).orderBy("code").execute();

it("RF-LP-09: said the same, it keeps its stock with its new code", { timeout: 30_000 }, async () => {
  const app = await stocked();
  const { sheetId, step } = pathOf(await app.importSheet(sheetOf("erpa", recoded)));
  expect(step.kind).toBe("question");
  expect((await say(app, sheetId, "Sí, cambió el código")).step.kind).toBe("imported");
  expect(await shelf(app)).toEqual([
    { code: "L2", stock_milli: 0, status: "listed" },
    { code: "L3", stock_milli: 0, status: "listed" },
    { code: "NUEVO-1", stock_milli: 7000, status: "listed" },
  ]);
});

it("RF-LP-09: a code another product had once goes on being that one's", { timeout: 30_000 }, async () => {
  const app = await stocked();
  const old = await app.db
    .selectFrom("product")
    .selectAll()
    .where("code", "=", "L3")
    .executeTakeFirstOrThrow();
  const gone = { ...old, id: "viejo", code: "NUEVO-1", status: "discontinued" as const };
  await app.db.insertInto("product").values(gone).execute();
  const { sheetId } = pathOf(await app.importSheet(sheetOf("erpa", recoded)));
  expect((await say(app, sheetId, "Sí, cambió el código")).step.kind).toBe("imported");
  expect((await shelf(app)).map(({ code, status }) => `${code} ${status}`)).toEqual([
    "L1 discontinued",
    "L2 listed",
    "L3 listed",
    "NUEVO-1 listed",
  ]);
});
