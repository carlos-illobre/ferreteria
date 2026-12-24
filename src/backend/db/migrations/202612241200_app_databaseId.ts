// The database's identifier, for the catalog the devices keep (ADR-0029 §4; S7 UI-3): one row, written at start
// (app/databaseId.ts). A new table: it adds (ADR-0021 §3).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("database_id")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("file_ref", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
};
