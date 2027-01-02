// RF-VE-10: a code taken off a product by hand does not come back with the supplier's next list, which brings it again.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ShippedRecipe } from "./shippedRecipes";
import { firstRows as first, listsApp, postJson, sheetOf, testRecipe } from "./testLists";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("./shippedRecipes", () => ({ shippedRecipes }));

afterEach(() => void shippedRecipes.splice(0));

// Each sheet is read in a process of its own: slower than the default 5 s under a loaded machine.
describe("a code taken off and the next list", { timeout: 20_000 }, () => {
  it("RF-VE-10: a code taken off by hand does not come back with the next list, which brings it again", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", first));
    await app.db.updateTable("product_barcode").set({ is_removed: 1 }).execute();
    app.setNow("2026-12-17T15:00:00.000Z");
    await app.importSheet(sheetOf("erpa", [["L1", "Llave acética 13 mm", 110, "7790001"]]));
    expect(await app.db.selectFrom("product_barcode").select(["code", "is_removed"]).execute()).toEqual([
      { code: "7790001", is_removed: 1 },
    ]);
  });

  it("RF-VE-10: a code associated by hand that the list also brings, taken off, does not come back once another is associated", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", [["L1", "Llave acética 13 mm", 100]]));
    const { id: productId } = await app.db.selectFrom("product").select("id").executeTakeFirstOrThrow();
    const associate = (barcode: string) =>
      app.request("/api/catalog/barcode", postJson({ productId, barcode }));
    await associate("7790001");
    app.setNow("2026-12-17T15:00:00.000Z");
    await app.importSheet(sheetOf("erpa", [["L1", "Llave acética 13 mm", 110, "7790001"]]));
    await app.request(
      "/api/catalog/removeBarcode",
      postJson({ productId, code: "7790001", isRemoved: true }),
    );
    await associate("7790002");
    app.setNow("2026-12-18T15:00:00.000Z");
    await app.importSheet(sheetOf("erpa", [["L1", "Llave acética 13 mm", 120, "7790001"]]));
    expect(
      await app.db.selectFrom("product_barcode").select("code").where("is_removed", "=", 0).execute(),
    ).toEqual([{ code: "7790002" }]);
  });
});
