// Supplier invoices (CU-15, RF-CO-04): to be paid by their due day, by business day for the purchases and
// payments of the reports (ADR-0039 §3).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("supplier_invoice")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("supplier_id", "text", (column) => column.notNull().references("supplier.id"))
    .addColumn("number", "text", (column) => column.notNull())
    .addColumn("total_cents", "integer", (column) => column.notNull())
    .addColumn("due_day", "text", (column) => column.notNull())
    .addColumn("paid_day", "text")
    .addColumn("receiving_id", "text", (column) => column.references("receiving.id"))
    .addColumn("created_at", "text", (column) => column.notNull())
    .addColumn("day", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db.schema.createIndex("supplier_invoice_day").on("supplier_invoice").column("day").execute();
  await db.schema
    .createIndex("supplier_invoice_paid_day")
    .on("supplier_invoice")
    .column("paid_day")
    .execute();
};
