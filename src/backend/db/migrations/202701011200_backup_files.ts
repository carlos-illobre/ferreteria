// RF-CF-32, ADR-0048 §17: the files that go with the copies: in which folder of each Google Drive, which ones each has or waits
// for and from when to when a copy needed them, how many are left to send, and when it was last up to date. Only adds (ADR-0021 §3).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  for (const table of ["backup_drive", "backup_drive_more"])
    await db.schema.alterTable(table).addColumn("files_folder_id", "text").execute();
  await db.schema.alterTable("backup_drive_space").addColumn("files_pending", "integer").execute();
  await db.schema.alterTable("backup_drive_space").addColumn("files_reason", "text").execute();
  await db.schema.alterTable("backup_drive_space").addColumn("arrived_at", "text").execute();
  await db.schema
    .createTable("backup_drive_file")
    .addColumn("slot", "integer", (column) => column.notNull())
    .addColumn("name", "text", (column) => column.notNull())
    .addColumn("drive_file_id", "text")
    .addColumn("size_bytes", "integer", (column) => column.notNull())
    .addColumn("needed_from", "text", (column) => column.notNull())
    .addColumn("needed_until", "text", (column) => column.notNull())
    .addPrimaryKeyConstraint("backup_drive_file_pk", ["slot", "name"])
    .modifyEnd(strictTable())
    .execute();
  await db.schema
    .createTable("backup_drive_noted")
    .addColumn("slot", "integer", (column) => column.notNull())
    .addColumn("copy_at", "text", (column) => column.notNull())
    .addPrimaryKeyConstraint("backup_drive_noted_pk", ["slot", "copy_at"])
    .modifyEnd(strictTable())
    .execute();
};
