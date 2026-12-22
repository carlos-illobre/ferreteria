// Retention of the copies (RF-CF-10, RF-CF-13, ADR-0048 §2 capa 3, §7, §9.4 and §11.6): what each copy was kept for
// when it was made, a copy found missing from Drive, the notice of an annual soon deleted, and a folder marked by
// another install. Nullable columns: they add (ADR-0021 §3).
import type { Kysely } from "kysely";

const columns = ["keep_until", "missing_at", "deletion_notice_at", "mark_install_id"] as const;

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.alterTable("backup_run").addColumn("keep_count", "integer").execute();
  for (const column of columns) await db.schema.alterTable("backup_run").addColumn(column, "text").execute();
};
