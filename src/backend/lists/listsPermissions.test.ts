// RF-VP-05 RF-VP-30 RF-VP-31, ADR-0059 §7: «Ver las planillas» on its own shows the lists and nothing else; whoever
// already had «Listas de precios» loses nothing.
import { afterEach, describe, expect, it, vi } from "vitest";
import { holdOnly } from "@backend/app/permissionFixtures";
import type { ShippedRecipe } from "./shippedRecipes";
import {
  csvOf,
  firstRows,
  listed,
  listsApp,
  postJson,
  secondRows,
  sheetOf,
  testRecipe,
  type ListsApp,
} from "./testLists";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("./shippedRecipes", () => ({ shippedRecipes }));

afterEach(() => void shippedRecipes.splice(0));

const withTwoImports = async (): Promise<ListsApp> => {
  shippedRecipes.push(testRecipe("erpa", "ERPA"));
  const app = await listsApp();
  await app.importSheet(sheetOf("erpa", firstRows));
  await app.importSheet(sheetOf("erpa", secondRows));
  return app;
};

describe("the permissions of Planillas", { timeout: 20_000 }, () => {
  it("RF-VP-31: with «Ver las planillas» only, the lists without their files nor the imports", async () => {
    const app = await withTwoImports();
    const whole = await listed(app);
    expect(whole.pastImports).toHaveLength(1);
    await holdOnly(app, ["lists.view"]);
    const [{ fileUrl, ...list }] = whole.lists as [(typeof whole.lists)[number]];
    expect(fileUrl).toBeDefined();
    expect(await listed(app)).toEqual({
      lists: [list],
      pastImports: [],
      lastImport: null,
      unfinished: [],
    });
  });

  it("RF-VP-05: with it alone, no upload, no import, no download and no history", async () => {
    const app = await withTwoImports();
    const file = (await listed(app)).lists[0]?.fileUrl as string;
    await holdOnly(app, ["lists.view"]);
    const sheet = { file: `${"a".repeat(64)}.csv`, fileName: "x.csv" };
    const answers = await Promise.all([
      app.upload(csvOf([["erpa"]])),
      app.request("/api/lists/import", postJson(sheet)),
      app.request(file),
      app.request("/api/price-history/history"),
      app.request("/api/lists/unanswered"),
      app.request("/api/lists/path/x"),
      app.request("/api/lists/answer", postJson({})),
      app.request("/api/lists/decide", postJson({})),
      app.request("/api/lists/redoRecipe", postJson({})),
      app.request("/api/lists/vat", postJson({})),
    ]);
    expect(answers.map(({ status }) => status)).toEqual(answers.map(() => 403));
  });

  it("RF-VP-30: a role that had only «Listas de precios» sees all it saw", async () => {
    const app = await withTwoImports();
    const before = await listed(app);
    await holdOnly(app, ["lists.import"]);
    expect(await listed(app)).toEqual(before);
  });

  it("RF-VP-05: without either, nothing", async () => {
    const app = await listsApp();
    await holdOnly(app, ["products.view"]);
    expect((await app.request("/api/lists/lists")).status).toBe(403);
  });
});
