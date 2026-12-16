// The stock ledger (CU-08, RF-IN-01, ADR-0023 §4): movements nobody edits, by product and by business day.
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("stock_movement")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("product_id", "text", (column) => column.notNull().references("product.id"))
    .addColumn("kind", "text", (column) => column.notNull())
    .addColumn("quantity_milli", "integer", (column) => column.notNull())
    .addColumn("stock_after_milli", "integer", (column) => column.notNull())
    .addColumn("origin_id", "text")
    .addColumn("write_off_reason", "text")
    .addColumn("reason_text", "text")
    .addColumn("user_id", "text", (column) => column.notNull().references("authorized_user.id"))
    .addColumn("created_at", "text", (column) => column.notNull())
    .addColumn("day", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db.schema
    .createIndex("stock_movement_product_id")
    .on("stock_movement")
    .columns(["product_id", "created_at"])
    .execute();
  await db.schema.createIndex("stock_movement_day").on("stock_movement").column("day").execute();
};
