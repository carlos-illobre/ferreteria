// Planillas (CU-04, RF-LP-05, RF-LP-06, RF-LP-18): each sheet keeps the kind of its stored file, to download it
// as uploaded, and whether its prices include VAT and where that comes from. The table was still empty
// everywhere, so it is made again (ADR-0021 §3: before production).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.dropTable("supplier_sheet").execute();
  await db.schema
    .createTable("supplier_sheet")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("supplier_id", "text", (column) => column.references("supplier.id"))
    .addColumn("file_hash", "text", (column) => column.notNull())
    .addColumn("file_kind", "text", (column) => column.notNull())
    .addColumn("file_name", "text", (column) => column.notNull())
    .addColumn("state", "text", (column) => column.notNull())
    .addColumn("parser_id", "text")
    .addColumn("uploaded_at", "text", (column) => column.notNull())
    .addColumn("imported_at", "text")
    .addColumn("product_count", "integer", (column) => column.notNull())
    .addColumn("offer_count", "integer", (column) => column.notNull())
    .addColumn("is_with_vat", "integer")
    .addColumn("vat_source", "text")
    .addColumn("parser_requested_at", "text")
    .addColumn("parser_request_state", "text")
    .modifyEnd(strictTable())
    .execute();
};
