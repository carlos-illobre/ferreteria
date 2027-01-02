// RF-VE-18, RF-IN-04, RF-IN-07, RF-IN-08, CU-08: a count, a minimum and a write-off sent by a screen that still shows the unit of before.
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import type { TestApp } from "@backend/app/testApp";
import { bag, bagApp, codeOf, later, rowOfProduct, sellBy } from "@backend/app/saleUnitFixtures";

const count = (app: TestApp, body: object): Promise<Response> =>
  app.request("/api/count/save", postJson({ productId: bag, ...body }));

describe("what an open screen sends in the unit it still shows", () => {
  it("RF-IN-04: 3 bags counted are 75 kg", async () => {
    const app = await bagApp();
    await sellBy(app, ["kg", 25]);
    later(app);
    await count(app, { quantity: 3, unit: null });
    expect((await rowOfProduct(app)).stock_milli).toBe(75_000);
    later(app);
    await count(app, { quantity: 80.5, unit: "kg" });
    expect((await rowOfProduct(app)).stock_milli).toBe(80_500);
    const { data } = await app.db
      .selectFrom("anomaly")
      .select("data")
      .where("type", "=", "countDifference")
      .orderBy("created_at", "desc")
      .executeTakeFirstOrThrow();
    expect(JSON.parse(String(data))).toMatchObject({ unit: "kg" });
  });

  it("RF-IN-08: 10 kg written off after going back to units are 0,4 of a bag", async () => {
    const app = await bagApp();
    await sellBy(app, ["kg", 25]);
    await sellBy(app, null);
    const body = { productId: bag, quantity: 10, reason: "Rota", unit: "kg" };
    expect((await app.request("/api/product/writeOff", postJson(body))).status).toBe(200);
    expect((await rowOfProduct(app)).stock_milli).toBe(3600);
  });

  it("RF-IN-07: a minimum of 2 bags is 50 kg; none stays none", async () => {
    const app = await bagApp();
    await sellBy(app, ["kg", 25]);
    const place = { productId: bag, location: null, minStock: 2, unit: null };
    await app.request("/api/product/place", postJson(place));
    expect((await rowOfProduct(app)).min_stock_milli).toBe(50_000);
    await app.request("/api/product/place", postJson({ ...place, minStock: null }));
    expect((await rowOfProduct(app)).min_stock_milli).toBeNull();
  });

  it("RF-VE-18: in a unit it never had, nothing is saved", async () => {
    const app = await bagApp();
    expect(await codeOf(await count(app, { quantity: 3, unit: "l" }))).toEqual([409, "unit_changed"]);
    expect(await codeOf(await count(app, { productId: "none", quantity: 3 }))).toEqual([
      404,
      "product_not_found",
    ]);
    expect((await rowOfProduct(app)).stock_milli).toBe(4000);
  });
});
