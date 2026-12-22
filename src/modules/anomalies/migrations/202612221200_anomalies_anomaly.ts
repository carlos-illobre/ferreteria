// The anomalies table (ADR-0052 §7, RF-AN-09), created only if it is missing: a host that already had one keeps it
// and its rows. Text and integer columns only; the host's tableEnd makes it strict where the engine needs it.
import type { Expression, Kysely } from "kysely";

export const up = async (db: Kysely<unknown>, tableEnd: Expression<unknown>): Promise<void> => {
  await db.schema
    .createTable("anomaly")
    .ifNotExists()
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("type", "text", (column) => column.notNull())
    .addColumn("key", "text", (column) => column.notNull().unique())
    .addColumn("subject", "text", (column) => column.notNull())
    .addColumn("data", "text")
    .addColumn("origin_id", "text")
    .addColumn("user_id", "text")
    .addColumn("created_at", "text", (column) => column.notNull())
    .addColumn("day", "text", (column) => column.notNull())
    .addColumn("closed_at", "text")
    .addColumn("reviewed_at", "text")
    .addColumn("reviewed_by", "text")
    .addColumn("review_comment", "text")
    .modifyEnd(tableEnd)
    .execute();
  await db.schema.createIndex("anomaly_day").ifNotExists().on("anomaly").column("day").execute();
  await db.schema.createIndex("anomaly_type").ifNotExists().on("anomaly").column("type").execute();
};
