// RF-LP-24: the prices somebody said are wrong: who, when, over which row and which price, and how it was settled; and the product says so
// while it is not. It only adds (ADR-0021 §3).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("price_doubt")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("product_id", "text", (column) => column.notNull().references("product.id"))
    .addColumn("user_id", "text", (column) => column.notNull())
    .addColumn("note", "text")
    .addColumn("price_e4", "integer")
    .addColumn("list_row", "integer")
    .addColumn("created_at", "text", (column) => column.notNull())
    .addColumn("settled_at", "text")
    .addColumn("settled_by", "text")
    .addColumn("result", "text")
    .modifyEnd(strictTable())
    .execute();
  await db.schema.createIndex("price_doubt_product").on("price_doubt").column("product_id").execute();
  await db.schema
    .alterTable("product")
    .addColumn("is_price_doubted", "integer", (column) => column.notNull().defaultTo(0))
    .execute();
};
