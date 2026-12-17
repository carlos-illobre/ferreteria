// «Usar el precio de la factura» and «Dejar el del pedido» through POST /api/anomalies/resolve (CU-03, RF-AN-02,
// RF-CO-09, RF-PR-08; ADR-0029 §2).
import { describe, expect, it } from "vitest";
import { lastOrderDiscounts } from "@backend/app/lastOrderDiscounts";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { addAnomaly, addProvisional, addStoredAnomaly, ids, suppliers } from "./anomaliesFixtures";

const resolve = (app: TestApp, body: unknown): Promise<Response> =>
  app.request("/api/anomalies/resolve", postJson(body));

// The wrench's list price is $ 9.420,10: $ 8.000 is 15,08 % off it.
const invoiceData = (productId: string) => ({
  supplier: "ERPA",
  orderCode: "P-0046",
  orderPrice: 8478.09,
  invoiceNumber: "A 0004-00018560",
  invoicePrice: 8000,
  productId,
});

const withInvoice = async () => {
  const app = await seededApp();
  const id = await addAnomaly(app, {
    type: "invoicePrice",
    subject: "Llave ajustable",
    data: invoiceData(ids.wrench),
  });
  return { app, id };
};

// RF-CO-05: an order to ERPA with the wrench at 10 % off, sent that day.
const addSentOrder = async ({ db }: TestApp, sentDay: string): Promise<void> => {
  await db
    .insertInto("purchase_order")
    .values({
      ...{ id: "order-46", number: 46, supplier_id: suppliers.erpa, status: "sent", discount_e2: 1000 },
      ...{ created_at: "2026-12-10T13:00:00.000Z", created_day: "2026-12-10", sent_day: sentDay },
      ...{ expected_day: null, received_day: null, cancelled_day: null },
      ...{ sent_total_cents: 847_809, sent_line_count: 1 },
    })
    .execute();
  await db
    .insertInto("purchase_order_line")
    .values({
      ...{ id: "order-46-line", order_id: "order-46", position: 0, product_id: ids.wrench },
      ...{ list_price_e4: 94_201_000, offer_price_e4: null, quantity_milli: 1000, discount_e2: null },
      received_milli: 0,
    })
    .execute();
};

const discount = async ({ db }: TestApp): Promise<number | undefined> =>
  (await lastOrderDiscounts(db, [ids.wrench])).get(ids.wrench);
const version = async ({ db }: TestApp): Promise<number> =>
  (
    await db
      .selectFrom("product")
      .select("catalog_version")
      .where("id", "=", ids.wrench)
      .executeTakeFirstOrThrow()
  ).catalog_version;

describe("the invoice's price (RF-CO-09)", () => {
  it("RF-AN-02: «Usar el precio de la factura» makes it the base of the price, and the devices get it", async () => {
    const { app, id } = await withInvoice();
    expect((await resolve(app, { id, way: "main", comment: "" })).status).toBe(200);
    expect(await discount(app)).toBe(1508);
    expect(await version(app)).toBe(2);
  });

  it("RF-PR-08: it wins over the order it came with, not over a later order or a new list price", async () => {
    const { app, id } = await withInvoice();
    await addSentOrder(app, "2026-12-10");
    await resolve(app, { id, way: "main", comment: "" });
    expect(await discount(app)).toBe(1508);
    await app.db.updateTable("purchase_order").set({ sent_day: "2026-12-20" }).execute();
    expect(await discount(app)).toBe(1000);
    await app.db.updateTable("purchase_order").set({ sent_day: "2026-12-10" }).execute();
    await app.db
      .updateTable("product")
      .set({ list_price_e4: 95_000_000 })
      .where("id", "=", ids.wrench)
      .execute();
    expect(await discount(app)).toBe(1000);
  });

  it("RF-AN-02: «Dejar el del pedido» only marks it reviewed", async () => {
    const { app, id } = await withInvoice();
    await resolve(app, { id, way: "other", comment: "" });
    expect([await discount(app), await version(app)]).toEqual([undefined, 1]);
    expect(await app.db.selectFrom("invoice_cost").selectAll().execute()).toEqual([]);
  });

  it("RF-AN-02: a product without a list price answers 409; without the product it is only reviewed", async () => {
    const app = await seededApp();
    const productId = await addProvisional(app);
    const provisional = await addAnomaly(app, {
      type: "invoicePrice",
      subject: "Tarugo",
      data: invoiceData(productId),
    });
    expect((await resolve(app, { id: provisional, way: "main", comment: "" })).status).toBe(409);
    const data = { ...invoiceData(ids.wrench), productId: undefined };
    const id = await addStoredAnomaly(app, { type: "invoicePrice", subject: "Llave ajustable", data });
    expect((await resolve(app, { id, way: "main", comment: "" })).status).toBe(200);
    expect(await discount(app)).toBeUndefined();
  });
});
