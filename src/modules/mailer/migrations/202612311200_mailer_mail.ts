// The mails asked for (ADR-0062 §6, RF-CR-10). Text columns only; the host's tableEnd makes it strict where the engine needs it.
import type { Expression, Kysely } from "kysely";

export const up = async (db: Kysely<unknown>, tableEnd: Expression<unknown>): Promise<void> => {
  await db.schema
    .createTable("mail")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("use_id", "text", (column) => column.notNull())
    .addColumn("target_id", "text")
    .addColumn("to_address", "text", (column) => column.notNull())
    .addColumn("subject", "text", (column) => column.notNull())
    .addColumn("attachment_name", "text")
    .addColumn("asked_by", "text", (column) => column.notNull())
    .addColumn("asked_at", "text", (column) => column.notNull())
    .addColumn("state", "text", (column) => column.notNull())
    .addColumn("failure", "text")
    .addColumn("ended_at", "text")
    .modifyEnd(tableEnd)
    .execute();
  // Those of one use and target, and those of the day.
  await db.schema
    .createIndex("mail_target")
    .on("mail")
    .columns(["use_id", "target_id", "asked_at"])
    .execute();
  await db.schema.createIndex("mail_asked_at").on("mail").column("asked_at").execute();
};
