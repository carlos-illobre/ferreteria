// RF-IN-10, RF-IN-13: what each product sold since a business day, voided sales aside: in how many sales it went
// and how much of it, in its unit of now (RF-VE-18).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { productUnits } from "@shared/sell/productUnits";
import type { SoldBy } from "@shared/sell/types";
import { unitOfRow } from "./unitOfRow";

export interface ProductSales {
  sales: number;
  sold: number;
}

// Of the products a person chose the unit of: few.
const chosenUnits = async (db: Kysely<Database>): Promise<Map<string, SoldBy>> => {
  const rows = await db
    .selectFrom("product")
    .select(["id", "unit", "unit_content_milli"])
    .where("unit_content_milli", "is not", null)
    .execute();
  return new Map(rows.map((row) => [row.id, unitOfRow(row)]));
};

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
      "line.unit",
      "line.unit_content_milli",
      eb.fn.count<number | string>("sale.id").distinct().as("sales"),
      eb.fn.sum<number | string>("line.quantity_milli").as("sold_milli"),
    ])
    .whereRef("line.sale_id", "=", "sale.id")
    .where("sale.day", ">=", fromDay)
    .where("sale.voided_at", "is", null)
    .groupBy(["line.product_id", "line.unit", "line.unit_content_milli"])
    .execute();
  // PostgreSQL answers counts and sums as text.
  const unitsNow = await chosenUnits(db);
  const sales = new Map<string, ProductSales>();
  for (const row of rows) {
    const now = unitsNow.get(row.product_id) ?? {};
    const sold = (Number(row.sold_milli) * productUnits(unitOfRow(row), now)) / 1000;
    const before = sales.get(row.product_id) ?? { sales: 0, sold: 0 };
    sales.set(row.product_id, { sales: before.sales + Number(row.sales), sold: before.sold + sold });
  }
  return sales;
};
