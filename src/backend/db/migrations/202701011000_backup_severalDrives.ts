// Several Google Drives (RF-CF-31, ADR-0048 §16): the first one stays as it was, in backup_drive and in backup_run, so the
// version before this one goes on working with it; the others, and where each copy is or why it is not, in tables of
// their own. Only adds (ADR-0021 §3).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  for (const column of ["connected_at", "cut_at"])
    await db.schema.alterTable("backup_drive").addColumn(column, "text").execute();
  await db.schema
    .createTable("backup_drive_more")
    .addColumn("slot", "integer", (column) => column.primaryKey().notNull())
    .addColumn("user_id", "text", (column) => column.notNull())
    .addColumn("install_id", "text", (column) => column.notNull())
    .addColumn("folder_id", "text")
    .addColumn("created_at", "text", (column) => column.notNull())
    .addColumn("connected_at", "text")
    .addColumn("cut_at", "text")
    .modifyEnd(strictTable())
    .execute();
  await db.schema
    .createTable("backup_drive_copy")
    .addColumn("run_id", "text", (column) => column.notNull())
    .addColumn("slot", "integer", (column) => column.notNull())
    .addColumn("drive_file_id", "text")
    .addColumn("reason", "text")
    .addColumn("trashed_at", "text")
    .addColumn("missing_at", "text")
    .addPrimaryKeyConstraint("backup_drive_copy_pk", ["run_id", "slot"])
    .modifyEnd(strictTable())
    .execute();
  await db.schema
    .createTable("backup_drive_space")
    .addColumn("slot", "integer", (column) => column.primaryKey().notNull())
    .addColumn("free_bytes", "integer")
    .addColumn("seen_at", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
};
