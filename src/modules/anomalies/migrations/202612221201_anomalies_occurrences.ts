// What a repeated anomaly counts (ADR-0052 §3, RF-AN-06, RF-AN-09): open_key, unique while an episode is open
// (both engines allow many nulls in a unique index), how many times and the last one. Nullable, so the rows stored
// before read as happening once. One column per statement: SQLite adds one at a time, and a unique one only by index.
import type { Kysely } from "kysely";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.alterTable("anomaly").addColumn("open_key", "text").execute();
  await db.schema.alterTable("anomaly").addColumn("occurrences", "integer").execute();
  await db.schema.alterTable("anomaly").addColumn("last_at", "text").execute();
  await db.schema.createIndex("anomaly_open_key").unique().on("anomaly").column("open_key").execute();
};
