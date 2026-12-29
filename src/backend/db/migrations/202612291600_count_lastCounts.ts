// RF-IN-10, RNF-20 `time.server`: the last count of each product, for Inventario, without going through every movement of the
// stock. Only the counts are in it: selling, receiving and the rest write nothing here.
import type { Kysely } from "kysely";
import type { Database } from "../schema";

export const up = async (db: Kysely<Database>): Promise<void> => {
  await db.schema
    .createIndex("stock_movement_count")
    .on("stock_movement")
    .columns(["product_id", "created_at", "kind"])
    .where("kind", "=", "count")
    .execute();
};
