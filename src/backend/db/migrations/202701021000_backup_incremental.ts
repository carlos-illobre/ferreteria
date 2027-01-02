// RF-CF-34, ADR-0048 §18: which full copy an incremental one needs, by its file's name; null: it is a full one, as every one of
// before. Only adds (ADR-0021 §3).
import type { Kysely } from "kysely";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.alterTable("backup_run").addColumn("base_name", "text").execute();
};
