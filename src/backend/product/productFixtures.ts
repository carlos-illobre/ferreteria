// Tests only (ADR-0046): the server with the common invented products, and what a product's screen shows on top:
// the lists that changed its price, an order, a sale at a price typed by hand. An empty id asks without one.
import type { Kysely } from "kysely";
import { testApp, type TestApp } from "@backend/app/testApp";
import { seed } from "@backend/db/seed/common";
import { commonIds } from "@backend/db/seed/commonIds";
import type { Database } from "@backend/db/schema";

export const { products: ids, suppliers, users } = commonIds;
// The common seed's day: Wednesday 16 Dec 2026, 12:00 in Argentina.
const at = "2026-12-16T15:00:00.000Z";

export const productApp = async (): Promise<TestApp> => {
  const app = await testApp();
  await seed(app.db, new Date(at));
  return app;
};

export const fileOf = async ({ request }: TestApp, id: string): Promise<unknown> =>
  (await request(`/api/product/file${id ? `?id=${id}` : ""}`)).json();

export const post = (body: unknown, headers: Record<string, string> = {}): RequestInit => ({
  method: "POST",
  body: JSON.stringify(body),
  headers: { "Content-Type": "application/json", ...headers },
});

// RF-LP-07: a list of ERPA on a day (noon in Argentina) that changed the wrench's price, in pesos.
export interface ListChange {
  day: string;
  before: number | null;
  now: number | null;
}

export const addLists = async (
  db: Kysely<Database>,
  changes: ListChange[],
  productId: string = ids.wrench,
): Promise<void> => {
  for (const [index, { day, before, now }] of changes.entries()) {
    const importId = `import-${productId}-${index}`;
    await db
      .insertInto("list_import")
      .values({
        ...{
          id: importId,
          supplier_id: suppliers.erpa,
          file_name: "lista.xlsx",
          imported_at: `${day}T15:00:00.000Z`,
        },
        ...{
          day,
          product_count: 1,
          new_count: 0,
          up_count: 0,
          down_count: 0,
          gone_count: 0,
          unread_count: 0,
        },
        average_change_e2: null,
      })
      .execute();
    const e4 = (price: number | null): number | null => (price === null ? null : Math.round(price * 10_000));
    await db
      .insertInto("list_price_change")
      .values({ import_id: importId, product_id: productId, before_e4: e4(before), now_e4: e4(now) })
      .execute();
  }
};

// RF-PR-08: an order of ERPA with the wrench, sent on a day, with the order's discount and its line's (e2).
export interface SentOrder {
  id: string;
  sentDay: string;
  orderE2: number;
  lineE2: number | null;
}

export const addOrder = async (
  db: Kysely<Database>,
  { id, sentDay, orderE2, lineE2 }: SentOrder,
): Promise<void> => {
  await db
    .insertInto("purchase_order")
    .values({
      ...{
        id,
        number: Number(id.slice(-1)),
        supplier_id: suppliers.erpa,
        status: "sent",
        discount_e2: orderE2,
      },
      ...{
        created_at: `${sentDay}T15:00:00.000Z`,
        created_day: sentDay,
        sent_day: sentDay,
        expected_day: null,
      },
      ...{ received_day: null, cancelled_day: null, sent_total_cents: null, sent_line_count: null },
    })
    .execute();
  await db
    .insertInto("purchase_order_line")
    .values({
      ...{
        id: `${id}-line`,
        order_id: id,
        position: 0,
        product_id: ids.wrench,
        list_price_e4: 94_201_000,
        offer_price_e4: null,
      },
      ...{ quantity_milli: 1000, discount_e2: lineE2, received_milli: 0 },
    })
    .execute();
};

// RF-PR-05: a sale of the wrench at a price typed by hand, by the second user.
export const addManualPrice = async (
  db: Kysely<Database>,
  createdAt: string,
  price: number,
): Promise<void> => {
  const saleId = `sale-${createdAt}`;
  await db
    .insertInto("sale")
    .values({
      ...{ id: saleId, sold_at: createdAt, day: createdAt.slice(0, 10), is_paper: 0, payment_method: "cash" },
      ...{ invoice_type: "B", customer_id: null, surcharge_e2: 0, total_cents: price * 100 },
      ...{ voided_at: null, void_reason: null, created_at: createdAt },
    })
    .execute();
  await db
    .insertInto("manual_price")
    .values({
      ...{ id: `manual-${createdAt}`, product_id: ids.wrench, sale_id: saleId, price_e4: price * 10_000 },
      ...{ user_id: users[1], created_at: createdAt },
    })
    .execute();
};
