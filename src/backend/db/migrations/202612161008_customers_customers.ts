// Customers (CU-14, RF-CC-01, RF-CC-06, RF-VE-03): before the sales, which may name one.
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("customer")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("name", "text", (column) => column.notNull())
    .addColumn("description", "text", (column) => column.notNull())
    .addColumn("logo_hash", "text")
    .addColumn("invoice_type", "text", (column) => column.notNull())
    .addColumn("cuit", "text")
    .addColumn("can_use_account", "integer", (column) => column.notNull())
    .addColumn("blocked_at", "text")
    .addColumn("created_at", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
};
