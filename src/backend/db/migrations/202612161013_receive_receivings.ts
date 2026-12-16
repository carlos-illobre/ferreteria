// Receivings (CU-13, RF-CO-02, RF-CO-07, RF-CO-08): the delivery note read from a photo, linked to the open
// order or without one, by business day for the purchases of the reports (ADR-0039 §3).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("receiving")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("supplier_id", "text", (column) => column.notNull().references("supplier.id"))
    .addColumn("order_id", "text", (column) => column.references("purchase_order.id"))
    .addColumn("number", "text", (column) => column.notNull())
    .addColumn("note_day", "text", (column) => column.notNull())
    .addColumn("created_at", "text", (column) => column.notNull())
    .addColumn("day", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db.schema.createIndex("receiving_day").on("receiving").column("day").execute();
  await db.schema.createIndex("receiving_order_id").on("receiving").column("order_id").execute();
  await db.schema
    .createTable("receiving_line")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("receiving_id", "text", (column) =>
      column.notNull().references("receiving.id").onDelete("cascade"),
    )
    .addColumn("position", "integer", (column) => column.notNull())
    .addColumn("product_id", "text", (column) => column.notNull().references("product.id"))
    .addColumn("read_text", "text", (column) => column.notNull())
    .addColumn("quantity_milli", "integer", (column) => column.notNull())
    .addColumn("units_per_pack", "integer", (column) => column.notNull())
    .addColumn("unit_price_e4", "integer", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db.schema
    .createIndex("receiving_line_receiving_id")
    .on("receiving_line")
    .column("receiving_id")
    .execute();
};
