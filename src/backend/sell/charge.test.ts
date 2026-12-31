// Charging a sale against the real server (CU-09 step 5, RF-VE-02..04, RF-PR-02, RF-PR-06, RF-PR-11, RF-PR-13;
// ADR-0022 §5, ADR-0028 §6, ADR-0039 §2).
import { describe, expect, it } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import type { ChargeSale } from "@shared/sell/types";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import { addCustomers, customerIds, ids, line, sale } from "./sellFixtures";

const charge = (app: TestApp, body: ChargeSale | unknown, headers: Record<string, string> = {}) =>
  app.request("/api/sell/charge", postJson(body, headers));
const sales = ({ db }: TestApp) => db.selectFrom("sale").selectAll().execute();
const lines = ({ db }: TestApp) => db.selectFrom("sale_line").selectAll().orderBy("position").execute();
const product = ({ db }: TestApp, id: string) =>
  db
    .selectFrom("product")
    .select(["stock_milli", "last_markup_e2", "catalog_version"])
    .where("id", "=", id)
    .executeTakeFirstOrThrow();

describe("charging a sale", () => {
  it("CU-09: the sale, its lines with price and cost, the stock and the markup are recorded", async () => {
    const app = await seededApp();
    const wrench = line(ids.wrench, { quantity: 2, markup: 50 });
    const response = await charge(app, sale([wrench, line(ids.cable, { quantity: 12.5, markup: 200 })]));
    expect(response.status).toBe(200);
    const done = (await response.json()) as { saleId: string; total: number };
    // 2 × 17 097,48 + 12,5 × 3 230,70 = 74 578,73 → 75 000 (RF-PR-06).
    expect(done.total).toBe(75_000);
    expect(await sales(app)).toEqual([
      expect.objectContaining({
        id: done.saleId,
        day: "2026-12-16",
        is_paper: 0,
        payment_method: "cash",
        invoice_type: "B",
        customer_id: null,
        surcharge_e2: 0,
        total_cents: 7_500_000,
      }),
    ]);
    expect(await lines(app)).toEqual([
      expect.objectContaining({
        product_id: ids.wrench,
        quantity_milli: 2000,
        unit_price_e4: 170_974_815,
        unit_cost_e4: 113_983_210,
        markup_e2: 5000,
        is_manual_price: 0,
        supplier_discount_e2: null,
      }),
      expect.objectContaining({ product_id: ids.cable, quantity_milli: 12_500, markup_e2: 20_000 }),
    ]);
    expect(await product(app, ids.wrench)).toMatchObject({ stock_milli: 1000, last_markup_e2: 5000 });
    expect((await product(app, ids.wrench)).catalog_version).toBeGreaterThan(1);
  });

  it("RF-PR-11, RF-PR-06: the payment's surcharge applies to the sum, then it is rounded up once", async () => {
    const app = await seededApp();
    await app.request("/api/admin/params", postJson({ values: { pay4: 10 } }));
    await charge(app, sale([line(ids.wrench)], { paymentMethod: "credit" }));
    // 17 097,48 × 1,10 = 18 807,23 → 19 000.
    expect(await sales(app)).toEqual([
      expect.objectContaining({ payment_method: "credit", surcharge_e2: 1000, total_cents: 1_900_000 }),
    ]);
  });

  it("RF-VE-02: a product without stock or never counted is sold too", async () => {
    const app = await seededApp();
    expect((await charge(app, sale([line(ids.superglue), line(ids.tape)]))).status).toBe(200);
    expect(await product(app, ids.tape)).toMatchObject({ stock_milli: -1000 });
    const movements = await app.db
      .selectFrom("stock_movement")
      .select("kind")
      .where("kind", "=", "sale")
      .execute();
    expect(movements).toHaveLength(2);
  });

  it("RF-PR-13: a price that changed since the device showed it charges nothing", async () => {
    const app = await seededApp();
    await app.db
      .updateTable("product")
      .set({ list_price_e4: 99_850_000 })
      .where("id", "=", ids.wrench)
      .execute();
    const response = await charge(app, sale([line(ids.wrench), line(ids.cable)]));
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: "price_changed" });
    expect(await sales(app)).toEqual([]);
    expect(await product(app, ids.cable)).toMatchObject({ stock_milli: 85_500, last_markup_e2: null });
  });

  it("RF-PR-05: a manual price is charged as typed and kept with who typed it; the line has no markup", async () => {
    const app = await seededApp();
    await charge(app, sale([line(ids.wrench, { manualPrice: 17_000 })]));
    expect(await lines(app)).toEqual([
      expect.objectContaining({ unit_price_e4: 170_000_000, is_manual_price: 1, markup_e2: null }),
    ]);
    const kept = await app.db
      .selectFrom("manual_price")
      .select(["product_id", "price_e4", "user_id"])
      .execute();
    expect(kept).toEqual([{ product_id: ids.wrench, price_e4: 170_000_000, user_id: app.userId }]);
  });

  it("RF-VE-03: the invoice and the customer go with the sale", async () => {
    const app = await seededApp();
    await addCustomers(app);
    await charge(app, sale([line(ids.wrench)], { invoiceType: "A", customerId: customerIds.plain }));
    expect(await sales(app)).toEqual([
      expect.objectContaining({ invoice_type: "A", customer_id: customerIds.plain }),
    ]);
  });

  it("RF-VE-04: on account, with a customer who can use it", async () => {
    const app = await seededApp();
    await addCustomers(app);
    const response = await charge(
      app,
      sale([line(ids.wrench)], { paymentMethod: "account", customerId: customerIds.account }),
    );
    expect(response.status).toBe(200);
  });

  it.each([
    ["without a customer", null, 409],
    ["with a customer who cannot use it", customerIds.plain, 409],
    ["with a blocked customer (RF-CC-06)", customerIds.blocked, 409],
    ["with a customer who does not exist", "nobody", 404],
  ])("RF-VE-04: on account %s, nothing is charged", async (_, customerId, status) => {
    const app = await seededApp();
    await addCustomers(app);
    const response = await charge(app, sale([line(ids.wrench)], { paymentMethod: "account", customerId }));
    expect(response.status).toBe(status);
    expect(await sales(app)).toEqual([]);
  });

  it("CU-09: a customer who does not exist is refused with any payment", async () => {
    const app = await seededApp();
    expect((await charge(app, sale([line(ids.wrench)], { customerId: "nobody" }))).status).toBe(404);
  });

  it("ADR-0028 §6: repeated with the same Idempotency-Key, it is charged once", async () => {
    const app = await seededApp();
    const key = { "Idempotency-Key": "charge-1" };
    const first = await (await charge(app, sale([line(ids.wrench)]), key)).json();
    expect(await (await charge(app, sale([line(ids.wrench)]), key)).json()).toEqual(first);
    expect(await sales(app)).toHaveLength(1);
    expect(await product(app, ids.wrench)).toMatchObject({ stock_milli: 2000 });
  });

  it.each([
    ["no lines", { lines: [] }],
    ["a quantity of 0", { lines: [line(ids.wrench, { quantity: 0 })] }],
    ["less than a thousandth of a unit (RF-VE-07)", { lines: [line(ids.wrench, { quantity: 0.0004 })] }],
    ["an unknown payment method", { paymentMethod: "cheque" }],
    ["an invoice C", { invoiceType: "C" }],
  ])("CU-09: a sale with %s is rejected with 400", async (_, change) => {
    const app = await seededApp();
    expect((await charge(app, { ...sale([line(ids.wrench)]), ...change })).status).toBe(400);
    expect(await sales(app)).toEqual([]);
  });
});
