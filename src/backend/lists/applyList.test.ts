// How a list changes the catalog (CU-04 step 4, RF-LP-07, RF-LP-09, RF-LP-13, RF-LP-14, RF-LP-16, ADR-0029 §2).
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ShippedRecipe } from "./shippedRecipes";
import { firstRows as first, listed, listsApp, sheetOf, testRecipe, type ListsApp } from "./testLists";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("./shippedRecipes", () => ({ shippedRecipes }));

afterEach(() => void shippedRecipes.splice(0));

const products = ({ db }: ListsApp) =>
  db
    .selectFrom("product")
    .select(["code", "status", "list_price_e4", "search_text", "catalog_version"])
    .orderBy("code")
    .execute();

// Each test reads its sheets as the server does, each in a process of its own (readBook, RNF-30): slower than the
// default 5 s under a loaded machine.
describe("the catalog after a list (CU-04 step 4)", { timeout: 20_000 }, () => {
  it("ADR-0029 §2: only the products that changed get a new catalog version", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", first));
    await app.importSheet(sheetOf("erpa", [...first.slice(0, 2), ["L3", "Sierra copa", 330]]));
    expect((await products(app)).map(({ catalog_version }) => catalog_version)).toEqual([1, 1, 2]);
  });

  it("ADR-0029 §2 RF-LP-22: a product that only moved to another row is no news for the devices", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", first));
    const [title, ...rows] = sheetOf("erpa", first);
    await app.importSheet([title as string[], [""], ...rows]);
    expect((await products(app)).map(({ catalog_version }) => catalog_version)).toEqual([1, 1, 1]);
    expect(await app.db.selectFrom("product").select("list_row").orderBy("code").execute()).toEqual([
      { list_row: 3 },
      { list_row: 4 },
      { list_row: 5 },
    ]);
  });

  it("RF-LP-07: a discontinued product that comes back is new again", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", first));
    app.setNow("2026-12-17T15:00:00.000Z");
    await app.importSheet(sheetOf("erpa", first.slice(0, 2)));
    app.setNow("2026-12-18T15:00:00.000Z");
    // Another file: the same one would be an old list (RF-LP-20).
    await app.importSheet([...sheetOf("erpa", first), [""]]);
    expect((await listed(app)).lastImport).toMatchObject({ newCount: 1, goneCount: 0, averageChange: 0 });
    expect((await products(app)).map(({ status }) => status)).toEqual(["listed", "listed", "listed"]);
  });

  it("RF-LP-14 RF-LP-13 RF-LP-16: a symbolic price is not for sale; quantity notes and offers are kept as read", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(
      sheetOf("erpa", [
        ["X1", "Exhibidor", 0.01],
        ["X2", "Cinta", 50, "", "x 12 un. $ 45 c/u", 40, "2026-12-31"],
      ]),
    );
    const rows = await app.db
      .selectFrom("product")
      .select(["code", "status", "quantity_note", "offer_price_e4", "offer_until_day"])
      .orderBy("code")
      .execute();
    expect(rows).toEqual([
      { code: "X1", status: "notForSale", quantity_note: null, offer_price_e4: null, offer_until_day: null },
      {
        code: "X2",
        status: "listed",
        quantity_note: "x 12 un. $ 45 c/u",
        offer_price_e4: 400_000,
        offer_until_day: "2026-12-31",
      },
    ]);
    expect((await listed(app)).lists[0]).toMatchObject({ productCount: 2, offerCount: 1 });
  });

  it("RF-LP-09: the same code of two suppliers is two products", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"), testRecipe("3ge", "3GE"));
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", first));
    app.setNow("2026-12-16T16:00:00.000Z");
    await app.importSheet(sheetOf("3ge", first));
    expect(await products(app)).toHaveLength(6);
    expect((await listed(app)).lists.map(({ supplier, state }) => [supplier, state])).toEqual([
      ["3GE", "new"],
      ["ERPA", "current"],
    ]);
  });
});
