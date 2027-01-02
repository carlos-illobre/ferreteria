// «Vincular con el sugerido» and «Elegir otro» through POST /api/anomalies/resolve (CU-03, RF-AN-02, RF-CO-08;
// ADR-0022 §5, ADR-0029 §2).
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { sellBy } from "@backend/app/saleUnitFixtures";
import { addAnomaly, addProvisional, ids } from "./anomaliesFixtures";

const resolve = (app: TestApp, body: unknown): Promise<Response> =>
  app.request("/api/anomalies/resolve", postJson(body));
const commentOf = async ({ db }: TestApp, id: string): Promise<string | null> =>
  (await db.selectFrom("anomaly").select("review_comment").where("id", "=", id).executeTakeFirstOrThrow())
    .review_comment;

describe("linking a provisional product (RF-CO-08)", () => {
  const withProvisional = async () => {
    const app = await seededApp();
    const productId = await addProvisional(app);
    const data = { productId, suggestedId: ids.screw, similarity: 92 };
    const id = await addAnomaly(app, { type: "provisionalProduct", subject: "Tarugo", data });
    return { app, id, productId };
  };
  const product = ({ db }: TestApp, id: string) =>
    db
      .selectFrom("product")
      .select(["stock_milli", "linked_product_id", "catalog_version"])
      .where("id", "=", id)
      .executeTakeFirstOrThrow();

  const unitsOf = async ({ db }: TestApp, id: string) =>
    db
      .selectFrom("product")
      .select(["stock_milli", "unit", "unit_content_milli"])
      .where("id", "=", id)
      .executeTakeFirstOrThrow();

  it("RF-VE-18: 3 that came join one sold by the kilo as what they bring", async () => {
    const { app, id } = await withProvisional();
    await sellBy(app, ["kg", 2.5], ids.screw);
    await resolve(app, { id, way: "main", comment: "" });
    expect(await unitsOf(app, ids.screw)).toEqual({
      ...{ stock_milli: 7500, unit: "kg", unit_content_milli: 2500 },
    });
  });

  it("RF-VE-18: what the provisional one was sold by goes with it, and the stock there was is converted", async () => {
    const { app, id, productId } = await withProvisional();
    await app.db.updateTable("product").set({ stock_milli: 2000 }).where("id", "=", ids.screw).execute();
    await sellBy(app, ["kg", 2.5], productId);
    await resolve(app, { id, way: "main", comment: "" });
    expect(await unitsOf(app, ids.screw)).toEqual({
      ...{ stock_milli: 12_500, unit: "kg", unit_content_milli: 2500 },
    });
  });

  it("RF-AN-02: «Vincular con el sugerido» moves its stock to the listed one and the devices drop it", async () => {
    const { app, id, productId } = await withProvisional();
    await resolve(app, { id, way: "main", comment: "" });
    expect(await product(app, productId)).toEqual({
      stock_milli: 0,
      linked_product_id: ids.screw,
      catalog_version: 2,
    });
    expect(await product(app, ids.screw)).toEqual({
      stock_milli: 3000,
      linked_product_id: null,
      catalog_version: 2,
    });
    const moves = await app.db
      .selectFrom("stock_movement")
      .select(["product_id", "kind", "quantity_milli", "stock_after_milli", "origin_id"])
      .where("kind", "=", "link")
      .orderBy("quantity_milli")
      .execute();
    expect(moves).toEqual([
      {
        product_id: productId,
        kind: "link",
        quantity_milli: -3000,
        stock_after_milli: 0,
        origin_id: productId,
      },
      {
        product_id: ids.screw,
        kind: "link",
        quantity_milli: 3000,
        stock_after_milli: 3000,
        origin_id: productId,
      },
    ]);
    expect(await commentOf(app, id)).toBe("Vincular con el sugerido");
  });

  it("RF-AN-02: «Elegir otro» links it with the product picked in the finder", async () => {
    const { app, id, productId } = await withProvisional();
    await resolve(app, { id, way: "other", comment: "", productId: ids.wrench });
    expect(await product(app, productId)).toMatchObject({ stock_milli: 0, linked_product_id: ids.wrench });
    expect(await product(app, ids.screw)).toMatchObject({ linked_product_id: null, catalog_version: 1 });
    expect(await commentOf(app, id)).toBe("Elegir otro");
  });

  it("RF-AN-02: «Elegir otro» without the product picked answers 400, and another provisional one 404", async () => {
    const { app, id, productId } = await withProvisional();
    expect((await resolve(app, { id, way: "other", comment: "" })).status).toBe(400);
    expect((await resolve(app, { id, way: "other", comment: "", productId })).status).toBe(404);
    expect(await commentOf(app, id)).toBeNull();
  });

  it("ADR-0022 §5: already linked by a list meanwhile, it answers 409 and nothing changes", async () => {
    const { app, id, productId } = await withProvisional();
    await app.db
      .updateTable("product")
      .set({ linked_product_id: ids.wrench })
      .where("id", "=", productId)
      .execute();
    expect((await resolve(app, { id, way: "main", comment: "" })).status).toBe(409);
    expect(await commentOf(app, id)).toBeNull();
  });

  it("RF-CO-08: a suggested product that does not exist answers 404", async () => {
    const app = await seededApp();
    const productId = await addProvisional(app);
    await app.db
      .updateTable("product")
      .set({ linked_product_id: productId })
      .where("id", "=", ids.screw)
      .execute();
    const id = await addAnomaly(app, {
      type: "provisionalProduct",
      subject: "Tarugo",
      data: { productId, suggestedId: ids.screw, similarity: 92 },
    });
    expect((await resolve(app, { id, way: "main", comment: "" })).status).toBe(404);
  });
});
