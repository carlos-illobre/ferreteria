// RF-VE-14, ADR-0029 §8: the products in the order they sell: in how many sales each one was in the 90 days before today,
// voided ones aside. Whole days, so it hardly changes during one. What a provisional product sold counts for the listed
// one it was linked to (RF-CO-08). Only ids go out, with a mark of what the list says: no quantity nor amount, since
// whoever has the finder gets it, also without Reportes.
import { createHash } from "node:crypto";
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { addDays } from "@modules/es-ar/shared/addDays";
import type { BestSellers } from "@shared/catalog/types";
import { businessDay } from "./businessDay";

const DAYS = 90;

const soldSince = (db: Kysely<Database>, today: string) =>
  db
    .selectFrom("sale_line as line")
    .innerJoin("sale", "sale.id", "line.sale_id")
    .innerJoin("product as sold", "sold.id", "line.product_id")
    .select((eb) => [
      eb.fn.coalesce("sold.linked_product_id", "sold.id").as("product_id"),
      eb.fn.count<number | string>("sale.id").distinct().as("sales"),
    ])
    .where("sale.day", ">=", addDays(today, -DAYS))
    .where("sale.day", "<", today)
    .where("sale.voided_at", "is", null)
    .groupBy((eb) => eb.fn.coalesce("sold.linked_product_id", "sold.id"));

const compareTexts = (a: string, b: string): number => Number(a > b) - Number(a < b);

export const bestSellersOf = async (db: Kysely<Database>, now: Date): Promise<BestSellers> => {
  const rows = await db
    .selectFrom(soldSince(db, businessDay(now)).as("counted"))
    .innerJoin("product", "product.id", "counted.product_id")
    .innerJoin("supplier", "supplier.id", "product.supplier_id")
    .select(["product.id", "product.search_text", "supplier.name as supplier", "counted.sales"])
    .execute();
  // With the same sales, the finder's own tie-break. Compared here: each database orders texts its own way.
  const ids = rows
    .sort(
      (a, b) =>
        Number(b.sales) - Number(a.sales) ||
        compareTexts(a.search_text, b.search_text) ||
        compareTexts(a.supplier, b.supplier) ||
        compareTexts(a.id, b.id),
    )
    .map(({ id }) => id);
  return { mark: createHash("sha256").update(ids.join()).digest("hex").slice(0, 16), ids };
};
