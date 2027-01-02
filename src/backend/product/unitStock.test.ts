// RF-VE-18, RF-IN-07, RNF-08, ADR-0023 §8: what happens to the stock and the minimum when what it brings is changed or taken back, and the minimum
// on the devices.
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { bag, bagApp, codeOf, rowOfProduct, sellBy } from "@backend/app/saleUnitFixtures";
import type { TestApp } from "@backend/app/testApp";
import type { CatalogChanges, CatalogRow } from "@shared/catalog/types";

const catalogRow = async (app: TestApp): Promise<CatalogRow> => {
  const answer = await app.request("/api/catalog/changes?since=0");
  return ((await answer.json()) as CatalogChanges).rows.find(({ id }) => id === bag) as CatalogRow;
};

describe("the stock and the minimum", () => {
  it("RF-VE-18: 1 accepted by mistake and then 25: 4 bags counted are 100 kg, and the minimum 25; and back", async () => {
    const app = await bagApp();
    await sellBy(app, ["kg", 1]);
    expect(await codeOf(await sellBy(app, ["kg", 25, null]))).toEqual([409, "stock_unsaid"]);
    await sellBy(app, ["kg", 25, true]);
    expect(await rowOfProduct(app)).toMatchObject({
      ...{ unit_content_milli: 25_000, stock_milli: 100_000, min_stock_milli: 25_000 },
    });
    await sellBy(app, ["kg", 1, true]);
    expect(await rowOfProduct(app)).toMatchObject({ stock_milli: 4000, min_stock_milli: 1000 });
  });

  it("RF-VE-18: with nothing counted nor a minimum, nobody is asked", async () => {
    const app = await bagApp();
    const empty = { stock_milli: 0, min_stock_milli: null };
    await app.db.updateTable("product").set(empty).where("id", "=", bag).execute();
    await sellBy(app, ["kg", 1]);
    expect((await sellBy(app, ["kg", 25, null])).status).toBe(200);
  });

  it("RNF-08: taken back, the minimum is the one it was, to the thousandth", async () => {
    const app = await bagApp();
    await sellBy(app, ["kg", 3]);
    const place = { productId: bag, location: null, minStock: 0.1, unit: "kg" };
    await app.request("/api/product/place", postJson(place));
    await sellBy(app, null);
    expect((await rowOfProduct(app)).min_stock_milli).toBe(33);
    await sellBy(app, ["kg", 3]);
    expect((await rowOfProduct(app)).min_stock_milli).toBe(100);
    await sellBy(app, null);
    await app.request("/api/product/place", postJson({ ...place, minStock: 2, unit: null }));
    await sellBy(app, ["kg", 3]);
    expect((await rowOfProduct(app)).min_stock_milli).toBe(6000);
  });

  it("RF-IN-07: the devices have the minimum of what is sold by the kilo, to ask for it", async () => {
    const app = await bagApp();
    expect(await catalogRow(app)).not.toHaveProperty("minStock");
    await sellBy(app, ["kg", 25]);
    expect((await catalogRow(app)).minStock).toBe(25);
    const before = (await rowOfProduct(app)).catalog_version;
    const place = { productId: bag, location: null, minStock: 30, unit: "kg" };
    await app.request("/api/product/place", postJson(place));
    expect((await rowOfProduct(app)).catalog_version).toBeGreaterThan(before);
    expect((await catalogRow(app)).minStock).toBe(30);
  });
});
