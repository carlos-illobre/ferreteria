// Copias de seguridad (CU-20, ADR-0048 §2, §9, §11.9): every copy, restore test, restore and alert with its result
// (backup_run), and the connection with Drive (backup_drive). New tables: they add (ADR-0021 §3).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("backup_run")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("operation", "text", (column) => column.notNull())
    .addColumn("copy_kind", "text")
    .addColumn("status", "text", (column) => column.notNull())
    // 1 while the run goes on, null once it ends: the unique index lets one run at a time (ADR-0048 §6).
    .addColumn("busy", "integer", (column) => column.unique())
    .addColumn("started_at", "text", (column) => column.notNull())
    .addColumn("finished_at", "text")
    .addColumn("file_name", "text")
    .addColumn("drive_file_id", "text")
    .addColumn("size_bytes", "integer")
    .addColumn("raw_bytes", "integer")
    .addColumn("sha256", "text")
    .addColumn("raw_sha256", "text")
    .addColumn("reason", "text")
    .addColumn("reason_params", "text")
    .addColumn("trashed_at", "text")
    .addColumn("is_notified", "integer", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db.schema
    .createTable("backup_drive")
    .addColumn("install_id", "text", (column) => column.primaryKey())
    .addColumn("folder_id", "text")
    .addColumn("created_at", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
};
