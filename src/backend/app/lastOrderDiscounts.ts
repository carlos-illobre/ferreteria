// RF-PR-08: the discount of the last order sent with each product (its line's, or the order's), in hundredths of a
// percent; a product never ordered is not in the map. RF-AN-02, RF-CO-09: an invoice's price kept from Anomalías
// («Usar el precio de la factura») takes its place, as the discount it means over the list price, until the list
// price changes or a later order is sent. at: as it was then, without what was sent or kept later (ADR-0039 §2). The products by their ids, or by a query of them (the catalog's changed
// rows).
import type { Expression, ExpressionBuilder, Kysely, SelectQueryBuilder, SqlBool } from "kysely";
import { businessDay } from "./businessDay";
import type { Database } from "@backend/db/schema";

export type ProductIds = readonly string[] | SelectQueryBuilder<Database, "product", { id: string }>;

interface OrderDiscount {
  e2: number;
  day: string;
}

// An order keeps the day it was sent: one of the same day, only if it was already made.
export const sentBy =
  (at: Date) =>
  (eb: ExpressionBuilder<{ purchase: Database["purchase_order"] }, "purchase">): Expression<SqlBool> => {
    const day = businessDay(at);
    return eb.or([
      eb("purchase.sent_day", "<", day),
      eb.and([eb("purchase.sent_day", "=", day), eb("purchase.created_at", "<=", at.toISOString())]),
    ]);
  };

const orderDiscounts = async (
  db: Kysely<Database>,
  ids: ProductIds,
  at?: Date,
): Promise<Map<string, OrderDiscount>> => {
  const lines = await db
    .selectFrom("purchase_order_line as line")
    .innerJoin("purchase_order as purchase", "purchase.id", "line.order_id")
    .select([
      "line.product_id",
      "line.discount_e2 as line_e2",
      "purchase.discount_e2 as order_e2",
      "purchase.sent_day",
    ])
    .where("line.product_id", "in", ids)
    .where("purchase.status", "in", ["sent", "partial", "received"])
    .$if(at !== undefined, (query) => query.where(sentBy(at as Date)))
    .orderBy("purchase.sent_day")
    .orderBy("purchase.created_at")
    // A sent order has its day.
    .$narrowType<{ sent_day: string }>()
    .execute();
  // Ordered from the oldest: the last one sent wins.
  return new Map(
    lines.map((line) => [line.product_id, { e2: line.line_e2 ?? line.order_e2, day: line.sent_day }]),
  );
};

// Only while the product's list price is the one the invoice's price was kept against.
const invoiceCosts = (db: Kysely<Database>, ids: ProductIds, at?: Date) =>
  db
    .selectFrom("invoice_cost as cost")
    .innerJoin("product", "product.id", "cost.product_id")
    .select(["cost.product_id", "cost.cost_e4", "cost.list_price_e4", "cost.day"])
    .where("cost.product_id", "in", ids)
    .whereRef("cost.list_price_e4", "=", "product.list_price_e4")
    .$if(at !== undefined, (query) => query.where("cost.created_at", "<=", (at as Date).toISOString()))
    .execute();

export const lastOrderDiscounts = async (
  db: Kysely<Database>,
  ids: ProductIds,
  at?: Date,
): Promise<Map<string, number>> => {
  const orders = await orderDiscounts(db, ids, at);
  const discounts = new Map([...orders].map(([id, order]) => [id, order.e2]));
  for (const cost of await invoiceCosts(db, ids, at)) {
    // The invoice comes after its order: an order sent the same day is that one, not a later one.
    if ((orders.get(cost.product_id)?.day ?? "") <= cost.day)
      discounts.set(cost.product_id, Math.round(10_000 * (1 - cost.cost_e4 / cost.list_price_e4)));
  }
  return discounts;
};
