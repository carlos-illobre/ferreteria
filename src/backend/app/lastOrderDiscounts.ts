// RF-PR-08: the discount of the last order sent with each product (its line's, or the order's), in hundredths of a
// percent; a product never ordered is not in the map. RF-AN-02, RF-CO-09: an invoice's price kept from Anomalías
// («Usar el precio de la factura») takes its place, as the discount it means over the list price, until the list
// price changes or a later order is sent. The products by their ids, or by a query of them (the catalog's changed
// rows).
import type { Kysely, SelectQueryBuilder } from "kysely";
import type { Database } from "@backend/db/schema";

export type ProductIds = readonly string[] | SelectQueryBuilder<Database, "product", { id: string }>;

interface OrderDiscount {
  e2: number;
  day: string;
}

const orderDiscounts = async (db: Kysely<Database>, ids: ProductIds): Promise<Map<string, OrderDiscount>> => {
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
const invoiceCosts = (db: Kysely<Database>, ids: ProductIds) =>
  db
    .selectFrom("invoice_cost as cost")
    .innerJoin("product", "product.id", "cost.product_id")
    .select(["cost.product_id", "cost.cost_e4", "cost.list_price_e4", "cost.day"])
    .where("cost.product_id", "in", ids)
    .whereRef("cost.list_price_e4", "=", "product.list_price_e4")
    .execute();

export const lastOrderDiscounts = async (
  db: Kysely<Database>,
  ids: ProductIds,
): Promise<Map<string, number>> => {
  const orders = await orderDiscounts(db, ids);
  const discounts = new Map([...orders].map(([id, order]) => [id, order.e2]));
  for (const cost of await invoiceCosts(db, ids)) {
    // The invoice comes after its order: an order sent the same day is that one, not a later one.
    if ((orders.get(cost.product_id)?.day ?? "") <= cost.day)
      discounts.set(cost.product_id, Math.round(10_000 * (1 - cost.cost_e4 / cost.list_price_e4)));
  }
  return discounts;
};
