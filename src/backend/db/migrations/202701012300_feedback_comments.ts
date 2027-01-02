// Sugerencias (CU-17, RF-EM-05 to RF-EM-08): the comments of a report; how many times it was edited, by whom last and what
// it said at first; and up to where each person saw each report, by the turn of the common counter. Only adds: a server of
// before goes on with its two tables.
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

interface Seeded {
  counter: { name: string; value: number };
}

const addComments = async (db: Kysely<Seeded>): Promise<void> => {
  await db.schema
    .createTable("feedback_comment")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("report_id", "text", (column) =>
      column.notNull().references("feedback_report.id").onDelete("cascade"),
    )
    .addColumn("user_id", "text", (column) => column.notNull().references("authorized_user.id"))
    .addColumn("text", "text", (column) => column.notNull())
    .addColumn("created_at", "text", (column) => column.notNull())
    .addColumn("edited_at", "text")
    .addColumn("turn", "integer", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db.schema
    .createIndex("feedback_comment_report")
    .on("feedback_comment")
    .columns(["report_id", "turn"])
    .execute();
};

export const up = async (db: Kysely<Seeded>): Promise<void> => {
  await addComments(db);
  await db.schema
    .createTable("feedback_edit")
    .addColumn("report_id", "text", (column) =>
      column.primaryKey().references("feedback_report.id").onDelete("cascade"),
    )
    .addColumn("version", "integer", (column) => column.notNull())
    .addColumn("original_kind", "text", (column) => column.notNull())
    .addColumn("original_message", "text", (column) => column.notNull())
    .addColumn("user_id", "text", (column) => column.notNull().references("authorized_user.id"))
    .addColumn("edited_at", "text", (column) => column.notNull())
    .addColumn("turn", "integer", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db.schema
    .createTable("feedback_seen")
    .addColumn("report_id", "text", (column) =>
      column.notNull().references("feedback_report.id").onDelete("cascade"),
    )
    .addColumn("user_id", "text", (column) => column.notNull().references("authorized_user.id"))
    .addColumn("turn", "integer", (column) => column.notNull())
    .addPrimaryKeyConstraint("feedback_seen_pk", ["report_id", "user_id"])
    .modifyEnd(strictTable())
    .execute();
  await db.insertInto("counter").values({ name: "feedback", value: 0 }).execute();
};
