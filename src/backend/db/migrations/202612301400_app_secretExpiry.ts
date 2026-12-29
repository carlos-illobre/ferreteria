// The day each service's key expires, as its service told it (RF-CF-27, ADR-0049 §3.7), never the key; and the last
// notice given about it. A new table: it adds (ADR-0021 §3).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("secret_expiry")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("expires_at", "text", (column) => column.notNull())
    .addColumn("told_stage", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
};
