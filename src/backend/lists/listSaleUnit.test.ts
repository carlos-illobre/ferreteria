// RF-VE-18, RF-LP-07, CU-04: what a person chose a product to be sold by stays with every new list, also when it was left out of one; the unit a list
// gives is the list's.
import { afterEach, describe, expect, it, vi } from "vitest";
import { rowOfProduct, sellBy } from "@backend/app/saleUnitFixtures";
import { listFields, type ListedProduct } from "./listProductRow";
import type { ShippedRecipe } from "./shippedRecipes";
import { listsApp, sheetOf, testRecipe } from "./testLists";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("./shippedRecipes", () => ({ shippedRecipes }));

afterEach(() => void shippedRecipes.splice(0));

describe("a new list of a product sold by the kilo", { timeout: 20_000 }, () => {
  it("RF-VE-18: brings the new price of the bag, and the product stays by the kilo; out of a list and back, too", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", [["B1", "Cal en bolsa", 50_000]]));
    const { id } = await app.db.selectFrom("product").select("id").executeTakeFirstOrThrow();
    await sellBy(app, ["kg", 25], id);
    const kilos = { unit: "kg", unit_content_milli: 25_000 };
    app.setNow("2026-12-17T15:00:00.000Z");
    await app.importSheet(sheetOf("erpa", [["B1", "Cal en bolsa", 60_000]]));
    expect(await rowOfProduct(app, id)).toMatchObject({ ...kilos, list_price_e4: 600_000_000 });
    app.setNow("2026-12-18T15:00:00.000Z");
    await app.importSheet(sheetOf("erpa", [["B2", "Otra cosa", 10]]));
    expect(await rowOfProduct(app, id)).toMatchObject({ ...kilos, status: "discontinued" });
    app.setNow("2026-12-19T15:00:00.000Z");
    await app.importSheet(sheetOf("erpa", [["B1", "Cal en bolsa", 70_000]]));
    expect(await rowOfProduct(app, id)).toMatchObject({ ...kilos, status: "listed" });
  });

  it("RF-VE-18: the unit the list gives takes the place of the chosen one, with its price", () => {
    const inLitres: ListedProduct = {
      ...{ code: "B1", name: "Cal", brand: null, presentation: null, barcodes: [], unitsPerPack: null },
      ...{ listPriceE4: 20_000, supplierPriceE4: null, vatRateE2: null, quantityNote: null },
      ...{ offerPriceE4: null, offerUntilDay: null, unit: "l", sheet: "Hoja1" },
    };
    const terms = { isWithVat: false, generalVatE2: 2100, symbolicE4: 100 };
    const had = { unit: "kg", unit_content_milli: 25_000 } as const;
    expect(listFields(inLitres, terms, had)).toMatchObject({
      ...{ unit: "l", unit_content_milli: null },
    });
  });
});
