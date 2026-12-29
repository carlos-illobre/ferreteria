// RF-IN-10, RF-IN-13: what each product sold since a business day, voided sales aside: in how many sales it went
// and how much of it, in its unit.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

export interface ProductSales {
  sales: number;
  sold: number;
}

export const countSales = async (
  db: Kysely<Database>,
  fromDay: string,
): Promise<Map<string, ProductSales>> => {
  // The sales of those days first, and only their lines after: crossJoin keeps SQLite in that order.
  const rows = await db
    .selectFrom("sale")
    .crossJoin("sale_line as line")
    .select((eb) => [
      "line.product_id",
      eb.fn.count<number | string>("sale.id").distinct().as("sales"),
      eb.fn.sum<number | string>("line.quantity_milli").as("sold_milli"),
    ])
    .whereRef("line.sale_id", "=", "sale.id")
    .where("sale.day", ">=", fromDay)
    .where("sale.voided_at", "is", null)
    .groupBy("line.product_id")
    .execute();
  // PostgreSQL answers counts and sums as text.
  return new Map(
    rows.map((row) => [row.product_id, { sales: Number(row.sales), sold: Number(row.sold_milli) / 1000 }]),
  );
};
