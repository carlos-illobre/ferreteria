// Sugerencias (CU-17, RF-EM-01): each capture keeps what it shows («Vender», «Imagen 1»). The table was still
// empty everywhere, so it is made again with the name (ADR-0021 §3: before production).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.dropTable("feedback_shot").execute();
  await db.schema
    .createTable("feedback_shot")
    .addColumn("report_id", "text", (column) =>
      column.notNull().references("feedback_report.id").onDelete("cascade"),
    )
    .addColumn("position", "integer", (column) => column.notNull())
    .addColumn("name", "text", (column) => column.notNull())
    .addColumn("file_hash", "text", (column) => column.notNull())
    .addPrimaryKeyConstraint("feedback_shot_pk", ["report_id", "position"])
    .modifyEnd(strictTable())
    .execute();
};
