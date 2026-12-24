// The last check of the activity's whole chain (RF-AU-13, ADR-0050 §6): one row, written by the daily task
// (daily/auditChain.ts), when and how many entries matched. Not a parameter of Administración. A new table: it adds
// (ADR-0021 §3).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("audit_chain_check")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("checked_at", "text", (column) => column.notNull())
    .addColumn("checked", "integer", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
};
