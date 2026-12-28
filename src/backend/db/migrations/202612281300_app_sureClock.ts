// A server clock that jumps (RNF-33): how long it has gone without one, which rules what is deleted by its age
// (app/sureNow.ts), and when the backups' timer really made its last scheduled copy and its last test
// (backup/backupTurns.ts). New tables: it adds (ADR-0021 §3).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("sure_clock")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("seen_at", "text", (column) => column.notNull())
    .addColumn("boot_id", "text", (column) => column.notNull())
    .addColumn("uptime_s", "integer", (column) => column.notNull())
    .addColumn("steady_s", "integer", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db.schema
    .createTable("backup_turn")
    .addColumn("operation", "text", (column) => column.primaryKey())
    .addColumn("boot_id", "text", (column) => column.notNull())
    .addColumn("uptime_s", "integer", (column) => column.notNull())
    .addColumn("is_waiting", "integer", (column) => column.notNull())
    .addColumn("held", "integer", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
};
