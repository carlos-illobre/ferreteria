// Planillas e Historial de precios (CU-04, ADR-0025 §5): the last sheet of each supplier and the pending ones,
// every import with only the prices that changed (RF-LP-07), and each parser's VAT answer (RF-LP-06).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

const createSheets = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("supplier_sheet")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("supplier_id", "text", (column) => column.references("supplier.id"))
    .addColumn("file_hash", "text", (column) => column.notNull())
    .addColumn("file_name", "text", (column) => column.notNull())
    .addColumn("state", "text", (column) => column.notNull())
    .addColumn("parser_id", "text")
    .addColumn("uploaded_at", "text", (column) => column.notNull())
    .addColumn("imported_at", "text")
    .addColumn("product_count", "integer", (column) => column.notNull())
    .addColumn("offer_count", "integer", (column) => column.notNull())
    .addColumn("parser_requested_at", "text")
    .addColumn("parser_request_state", "text")
    .modifyEnd(strictTable())
    .execute();
  await db.schema
    .createTable("parser_vat")
    .addColumn("parser_id", "text", (column) => column.primaryKey())
    .addColumn("is_with_vat", "integer", (column) => column.notNull())
    .addColumn("answered_at", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
};

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await createSheets(db);
  await db.schema
    .createTable("list_import")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("supplier_id", "text", (column) => column.notNull().references("supplier.id"))
    .addColumn("file_name", "text", (column) => column.notNull())
    .addColumn("imported_at", "text", (column) => column.notNull())
    .addColumn("day", "text", (column) => column.notNull())
    .addColumn("product_count", "integer", (column) => column.notNull())
    .addColumn("new_count", "integer", (column) => column.notNull())
    .addColumn("up_count", "integer", (column) => column.notNull())
    .addColumn("down_count", "integer", (column) => column.notNull())
    .addColumn("gone_count", "integer", (column) => column.notNull())
    .addColumn("unread_count", "integer", (column) => column.notNull())
    .addColumn("average_change_e2", "integer")
    .modifyEnd(strictTable())
    .execute();
  await db.schema.createIndex("list_import_supplier_id").on("list_import").column("supplier_id").execute();
  await db.schema
    .createTable("list_price_change")
    .addColumn("import_id", "text", (column) => column.notNull().references("list_import.id"))
    .addColumn("product_id", "text", (column) => column.notNull().references("product.id"))
    .addColumn("before_e4", "integer")
    .addColumn("now_e4", "integer")
    .addPrimaryKeyConstraint("list_price_change_pk", ["import_id", "product_id"])
    .modifyEnd(strictTable())
    .execute();
  await db.schema
    .createIndex("list_price_change_product_id")
    .on("list_price_change")
    .column("product_id")
    .execute();
};
