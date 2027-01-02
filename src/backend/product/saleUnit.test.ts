// RF-VE-18, CU-08, ADR-0023 §8: what a product is sold by, chosen by a person (POST /api/product/unit): its price, its stock and its minimum in the
// new unit, the ledger and Actividad, and back.
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import type { TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";
import type { AuditEntrySummary } from "@modules/audit/shared/types";
import { auditTypes } from "@shared/product/auditTypes";
import type { CatalogChanges, CatalogRow } from "@shared/catalog/types";
import { bag, bagApp, codeOf, later, rowOfProduct, sellBy } from "@backend/app/saleUnitFixtures";

const moves = ({ db }: TestApp) =>
  db
    .selectFrom("stock_movement")
    .select(["kind", "quantity_milli", "stock_after_milli", "unit", "unit_content_milli"])
    .where("product_id", "=", bag)
    .where("kind", "!=", "count")
    .orderBy("created_at")
    .execute();
const catalogRow = async (app: TestApp): Promise<CatalogRow> => {
  const answer = await app.request("/api/catalog/changes?since=0");
  return ((await answer.json()) as CatalogChanges).rows.find(({ id }) => id === bag) as CatalogRow;
};
const count = (app: TestApp, body: object): Promise<Response> =>
  app.request("/api/count/save", postJson({ productId: bag, ...body }));

describe("choosing what a product is sold by", () => {
  it("RF-VE-18: a bag of 25 kg at $ 50.000 is $ 2.000 per kilo, and its 4 bags are 100 kg", async () => {
    const app = await bagApp();
    expect((await sellBy(app, ["kg", 25])).status).toBe(200);
    expect(await rowOfProduct(app)).toMatchObject({
      ...{ unit: "kg", unit_content_milli: 25_000, stock_milli: 100_000, min_stock_milli: 25_000 },
      list_price_e4: 500_000_000,
    });
    expect(await catalogRow(app)).toMatchObject({
      ...{ listPrice: 2000, listedPrice: 50_000, content: 25, unit: "kg", stock: 100 },
    });
    expect(await moves(app)).toEqual([
      {
        ...{ kind: "unit", quantity_milli: 96_000, stock_after_milli: 100_000 },
        ...{ unit: "kg", unit_content_milli: 25_000 },
      },
    ]);
  });

  it("RF-VE-18: back to units, the price and the stock are the ones of before; the same again changes nothing", async () => {
    const app = await bagApp();
    await sellBy(app, ["kg", 25]);
    await sellBy(app, null);
    await sellBy(app, null);
    expect(await rowOfProduct(app)).toMatchObject({
      ...{ unit: null, unit_content_milli: null, stock_milli: 4000, min_stock_milli: 1000 },
    });
    const row = await catalogRow(app);
    expect([row.listPrice, "content" in row, "listedPrice" in row]).toEqual([50_000, false, false]);
    expect((await moves(app)).map(({ kind }) => kind)).toEqual(["unit", "unit"]);
  });

  it("RNF-08: taken back with nothing moved, the stock is the one it was, also when the sum is not even", async () => {
    const app = await bagApp();
    await sellBy(app, ["kg", 3]);
    await count(app, { quantity: 100, unit: "kg" });
    later(app);
    await sellBy(app, null);
    expect((await rowOfProduct(app)).stock_milli).toBe(33_333);
    await sellBy(app, ["kg", 3]);
    expect((await rowOfProduct(app)).stock_milli).toBe(100_000);
  });

  it("RF-VE-18: a bag that brings more now has other kilos to come, not the ones there are", async () => {
    const app = await bagApp();
    await sellBy(app, ["kg", 25]);
    await sellBy(app, ["kg", 20]);
    expect(await rowOfProduct(app)).toMatchObject({ unit_content_milli: 20_000, stock_milli: 100_000 });
    await sellBy(app, ["l", 10]);
    expect((await rowOfProduct(app)).stock_milli).toBe(50_000);
  });

  it("RF-IN-02: without a minimum nor a count, only what was written changes", async () => {
    const app = await bagApp();
    const change = { is_counted: 0 as const, stock_milli: -1000, min_stock_milli: null };
    await app.db.updateTable("product").set(change).where("id", "=", bag).execute();
    await sellBy(app, ["kg", 25]);
    expect(await rowOfProduct(app)).toMatchObject({ ...change, stock_milli: -25_000 });
  });

  it("RF-AU-05: Actividad says the unit, what it brings and the stock, before and after", async () => {
    const app = await bagApp();
    await sellBy(app, ["kg", 25]);
    const entries = await app.db.selectFrom("audit_entry").select(["id", "type"]).execute();
    const entry = entries.find(({ type }) => type === "product.unitSaved");
    const said = auditTypes.find(({ id }) => id === "product.unitSaved")?.text;
    expect(said?.({ targets: [], counts: {} } as unknown as AuditEntrySummary)).toBe(
      "Cambió la unidad en que se vende un producto",
    );
    const change = await app.db
      .selectFrom("audit_change")
      .select("fields")
      .where("entry_id", "=", String(entry?.id))
      .executeTakeFirstOrThrow();
    expect(JSON.parse(String(change.fields))).toMatchObject({
      unit: [null, "kg"],
      unit_content_milli: [null, 25_000],
      stock_milli: [4000, 100_000],
      min_stock_milli: [1000, 25_000],
    });
  });
});

describe("what is refused", () => {
  it("RF-VE-18: the unit the list gives is the list's", async () => {
    const app = await bagApp();
    const answer = await sellBy(app, ["kg", 25], commonIds.products.cable);
    expect(await codeOf(answer)).toEqual([409, "unit_of_list"]);
  });

  it.each([
    ["a unit without what it brings", "kg", null],
    ["units with something", null, 25],
    ["nothing", "kg", 0],
    ["too much", "kg", 100_001],
  ] as const)("RNF-30: %s", async (_what, unit, content) => {
    const body = postJson({ productId: bag, unit, content });
    expect((await (await bagApp()).request("/api/product/unit", body)).status).toBe(400);
  });

  it("one that does not exist", async () => {
    expect(await codeOf(await sellBy(await bagApp(), ["kg", 25], "none"))).toEqual([
      404,
      "product_not_found",
    ]);
  });
});
