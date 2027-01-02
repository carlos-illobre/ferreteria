// CU-11, RF-IN-06, RF-IN-07: what Inventario shows of each product besides its stock: where it is and its
// minimum, how much it sold in the progress' days and when it was last counted («Hoy, 10:42», «14/11»).
import type { Kysely } from "kysely";
import { chosenUnit } from "@backend/app/chosenUnit";
import { importedWhen } from "@backend/app/importedWhen";
import { written } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import type { StockPlace } from "@shared/catalog/types";
import type { CountFacts } from "@shared/count/types";
import type { ProductSales } from "@backend/app/countSales";

type Db = Kysely<Database>;

export const countPlaces = async (db: Db): Promise<Record<string, StockPlace>> => {
  const rows = await db
    .selectFrom("product")
    .select(["id", "location", "min_stock_milli", "unit", "unit_content_milli"])
    .where((eb) => eb.or([eb("location", "is not", null), eb("min_stock_milli", "is not", null)]))
    .execute();
  return Object.fromEntries(
    rows.map(({ id, location, min_stock_milli, ...row }) => [
      id,
      { location, minStock: min_stock_milli === null ? null : min_stock_milli / 1000, ...chosenUnit(row) },
    ]),
  );
};

const lastCounts = (db: Db) =>
  db
    .selectFrom("stock_movement")
    .select((eb) => ["product_id", eb.fn.max("created_at").as("at")])
    .where("kind", "=", written("count"))
    .groupBy("product_id")
    .execute();

export const countFacts = async (
  db: Db,
  sales: Map<string, ProductSales>,
  now: Date,
): Promise<Record<string, CountFacts>> => {
  const facts: Record<string, CountFacts> = {};
  for (const [productId, { sold }] of sales) facts[productId] = { sold, countedAt: null };
  for (const { product_id, at } of await lastCounts(db))
    facts[product_id] = { sold: facts[product_id]?.sold ?? 0, countedAt: importedWhen(at, now) };
  return facts;
};
