// Orders to suppliers (CU-12, RF-CO-01, RF-CO-05, RF-CO-06): numbered from the «order» counter, with their
// lines and what each receiving added.
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

const createLines = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("purchase_order_line")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("order_id", "text", (column) =>
      column.notNull().references("purchase_order.id").onDelete("cascade"),
    )
    .addColumn("position", "integer", (column) => column.notNull())
    .addColumn("product_id", "text", (column) => column.notNull().references("product.id"))
    .addColumn("list_price_e4", "integer", (column) => column.notNull())
    .addColumn("offer_price_e4", "integer")
    .addColumn("quantity_milli", "integer", (column) => column.notNull())
    .addColumn("discount_e2", "integer")
    .addColumn("received_milli", "integer", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db.schema
    .createIndex("purchase_order_line_order_id")
    .on("purchase_order_line")
    .column("order_id")
    .execute();
  await db.schema
    .createIndex("purchase_order_line_product_id")
    .on("purchase_order_line")
    .column("product_id")
    .execute();
};

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("purchase_order")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("number", "integer", (column) => column.notNull().unique())
    .addColumn("supplier_id", "text", (column) => column.notNull().references("supplier.id"))
    .addColumn("status", "text", (column) => column.notNull())
    .addColumn("discount_e2", "integer", (column) => column.notNull())
    .addColumn("created_at", "text", (column) => column.notNull())
    .addColumn("created_day", "text", (column) => column.notNull())
    .addColumn("sent_day", "text")
    .addColumn("expected_day", "text")
    .addColumn("received_day", "text")
    .addColumn("cancelled_day", "text")
    .addColumn("sent_total_cents", "integer")
    .addColumn("sent_line_count", "integer")
    .modifyEnd(strictTable())
    .execute();
  await db.schema
    .createIndex("purchase_order_supplier_status")
    .on("purchase_order")
    .columns(["supplier_id", "status"])
    .execute();
  await db.schema.createIndex("purchase_order_sent_day").on("purchase_order").column("sent_day").execute();
  await createLines(db);
};
