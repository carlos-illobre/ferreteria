// RF-PR-08: the discount of the last order sent with each product (its line's, or the order's), in hundredths of a
// percent; a product never ordered is not in the map. RF-AN-02, RF-CO-09: an invoice's price kept from Anomalías
// («Usar el precio de la factura») takes its place, as the discount it means over the list price, until the list
// price changes or a later order is sent. The products by their ids, or by a query of them (the catalog's changed
// rows). As it was when a sale was made: discountAt.
import type { Expression, ExpressionBuilder, Kysely, SelectQueryBuilder, SqlBool } from "kysely";
import type { DiscountChain } from "@shared/orders/discountChain";
import { businessDay } from "./businessDay";
import { storedChain, storedLineChain } from "./storedChain";
import type { Database } from "@backend/db/schema";

export type ProductIds = readonly string[] | SelectQueryBuilder<Database, "product", { id: string }>;

export interface LastDiscount {
  e2: number;
  // RF-CO-05: each one of them; none, when it comes from an invoice.
  chain: DiscountChain;
}
export interface OrderDiscount extends LastDiscount {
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

export const orderDiscounts = async (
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
      "line.discount_chain as line_chain",
      "purchase.discount_e2 as order_e2",
      "purchase.discount_chain as order_chain",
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
    lines.map((line) => {
      const chain =
        storedLineChain({ discount_e2: line.line_e2, discount_chain: line.line_chain }) ??
        storedChain({ discount_e2: line.order_e2, discount_chain: line.order_chain });
      return [line.product_id, { e2: line.line_e2 ?? line.order_e2, chain, day: line.sent_day }];
    }),
  );
};

export interface InvoiceKept {
  cost_e4: number;
  list_price_e4: number;
  day: string;
}

// The invoice comes after its order: an order sent the same day is that one, not a later one. In hundredths of a percent;
// undefined: the order rules.
export const invoiceDiscount = (
  order: OrderDiscount | undefined,
  { cost_e4, list_price_e4, day }: InvoiceKept,
): number | undefined =>
  (order?.day ?? "") <= day ? Math.round(10_000 * (1 - cost_e4 / list_price_e4)) : undefined;

// Only while the product's list price is the one the invoice's price was kept against.
const invoiceCosts = (
  db: Kysely<Database>,
  ids: ProductIds,
): Promise<(InvoiceKept & { product_id: string })[]> =>
  db
    .selectFrom("invoice_cost as cost")
    .innerJoin("product", "product.id", "cost.product_id")
    .select(["cost.product_id", "cost.cost_e4", "cost.list_price_e4", "cost.day"])
    .where("cost.product_id", "in", ids)
    .whereRef("cost.list_price_e4", "=", "product.list_price_e4")
    .execute();

// With what each one is made of, as the formula says it (RF-PR-04).
export const lastDiscountsOf = async (
  db: Kysely<Database>,
  ids: ProductIds,
): Promise<Map<string, LastDiscount>> => {
  const orders = await orderDiscounts(db, ids);
  const discounts = new Map<string, LastDiscount>(orders);
  for (const cost of await invoiceCosts(db, ids)) {
    const e2 = invoiceDiscount(orders.get(cost.product_id), cost);
    if (e2 !== undefined) discounts.set(cost.product_id, { e2, chain: [] });
  }
  return discounts;
};

export const lastOrderDiscounts = async (
  db: Kysely<Database>,
  ids: ProductIds,
): Promise<Map<string, number>> =>
  new Map([...(await lastDiscountsOf(db, ids))].map(([id, { e2 }]) => [id, e2]));
