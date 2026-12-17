// Anomalías (CU-03, RF-AN-02): «Usar el precio de la factura» keeps the invoice's cost of a product while its list
// price stays the same (RF-CO-09, RF-PR-08), and «Volver a contar» puts a product first among Inventario's
// suggestions until it is counted again (RF-IN-05, RF-IN-13). New tables only: they add (ADR-0021 §3).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("invoice_cost")
    .addColumn("product_id", "text", (column) => column.primaryKey().references("product.id"))
    .addColumn("cost_e4", "integer", (column) => column.notNull())
    .addColumn("list_price_e4", "integer", (column) => column.notNull())
    .addColumn("created_at", "text", (column) => column.notNull())
    .addColumn("day", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db.schema
    .createTable("recount")
    .addColumn("product_id", "text", (column) => column.primaryKey().references("product.id"))
    .addColumn("asked_at", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
};
