// RF-PR-08: the discount of the last order sent with each product (its line's, or the order's), in hundredths of a
// percent; a product never ordered is not in the map. The products by their ids, or by a query of them (the
// catalog's changed rows).
import type { Kysely, SelectQueryBuilder } from "kysely";
import type { Database } from "@backend/db/schema";

export type ProductIds = readonly string[] | SelectQueryBuilder<Database, "product", { id: string }>;

export const lastOrderDiscounts = async (
  db: Kysely<Database>,
  ids: ProductIds,
): Promise<Map<string, number>> => {
  const lines = await db
    .selectFrom("purchase_order_line as line")
    .innerJoin("purchase_order as purchase", "purchase.id", "line.order_id")
    .select(["line.product_id", "line.discount_e2 as line_e2", "purchase.discount_e2 as order_e2"])
    .where("line.product_id", "in", ids)
    .where("purchase.status", "in", ["sent", "partial", "received"])
    .orderBy("purchase.sent_day")
    .orderBy("purchase.created_at")
    .execute();
  // Ordered from the oldest: the last one sent wins.
  return new Map(lines.map(({ product_id, line_e2, order_e2 }) => [product_id, line_e2 ?? order_e2]));
};
