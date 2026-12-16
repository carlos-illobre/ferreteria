// Anomalies (CU-03, RF-AN-01..03): one per key, so opening it twice opens it once; listed by day.
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("anomaly")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("type", "text", (column) => column.notNull())
    .addColumn("key", "text", (column) => column.notNull().unique())
    .addColumn("subject", "text", (column) => column.notNull())
    .addColumn("data", "text")
    .addColumn("origin_id", "text")
    .addColumn("user_id", "text", (column) => column.references("authorized_user.id"))
    .addColumn("created_at", "text", (column) => column.notNull())
    .addColumn("day", "text", (column) => column.notNull())
    .addColumn("closed_at", "text")
    .addColumn("reviewed_at", "text")
    .addColumn("reviewed_by", "text", (column) => column.references("authorized_user.id"))
    .addColumn("review_comment", "text")
    .modifyEnd(strictTable())
    .execute();
  await db.schema.createIndex("anomaly_day").on("anomaly").column("day").execute();
};
