// The small record of each reading with AI (ADR-0024 §1, ADR-0026 §2): it stays after the photo is deleted, and
// the month's costs add up against the cap (RNF-23).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("ai_reading")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("kind", "text", (column) => column.notNull())
    .addColumn("file_hash", "text")
    .addColumn("bytes", "integer", (column) => column.notNull())
    .addColumn("duration_ms", "integer", (column) => column.notNull())
    .addColumn("cost_usd_e6", "integer", (column) => column.notNull())
    .addColumn("is_corrected", "integer", (column) => column.notNull())
    .addColumn("created_at", "text", (column) => column.notNull())
    .addColumn("day", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db.schema.createIndex("ai_reading_day").on("ai_reading").column("day").execute();
};
