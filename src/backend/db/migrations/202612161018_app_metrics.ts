// The hourly metrics of the assumptions (ADR-0024 §2): one row per indicator and hour, kept forever (§6).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("metric_hour")
    .addColumn("name", "text", (column) => column.notNull())
    .addColumn("hour", "text", (column) => column.notNull())
    .addColumn("count", "integer", (column) => column.notNull())
    .addColumn("sum", "integer", (column) => column.notNull())
    .addColumn("max", "integer", (column) => column.notNull())
    .addColumn("buckets", "text", (column) => column.notNull())
    .addPrimaryKeyConstraint("metric_hour_pk", ["name", "hour"])
    .modifyEnd(strictTable())
    .execute();
};
