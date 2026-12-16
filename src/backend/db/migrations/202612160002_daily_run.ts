// One row per business day whose daily tasks already started: the conditional insert picks who runs them
// (ADR-0037 §1).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("daily_run")
    .addColumn("day", "text", (column) => column.primaryKey())
    .addColumn("started_at", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
};
