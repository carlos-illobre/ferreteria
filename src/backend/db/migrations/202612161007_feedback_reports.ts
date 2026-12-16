// Sugerencias (CU-17, RF-EM-01..03): reports with who, when and from which screen, and their captures
// (ADR-0026 §5: kept while the report exists).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("feedback_report")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("kind", "text", (column) => column.notNull())
    .addColumn("state", "text", (column) => column.notNull())
    .addColumn("message", "text", (column) => column.notNull())
    .addColumn("from_title", "text", (column) => column.notNull())
    .addColumn("from_path", "text")
    .addColumn("user_id", "text", (column) => column.notNull().references("authorized_user.id"))
    .addColumn("created_at", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db.schema
    .createTable("feedback_shot")
    .addColumn("report_id", "text", (column) =>
      column.notNull().references("feedback_report.id").onDelete("cascade"),
    )
    .addColumn("position", "integer", (column) => column.notNull())
    .addColumn("file_hash", "text", (column) => column.notNull())
    .addPrimaryKeyConstraint("feedback_shot_pk", ["report_id", "position"])
    .modifyEnd(strictTable())
    .execute();
};
