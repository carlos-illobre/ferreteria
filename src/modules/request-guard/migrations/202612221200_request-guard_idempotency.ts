// The saved answers of the actions (ADR-0028 §6, ADR-0054 §2): the table and its index are created only if they are
// missing, so a host that already has them (Ferrebress, from its own earlier migrations) keeps them as they are.
// Text and integer columns only; the host's tableEnd makes it strict where the engine needs it.
import type { Expression, Kysely } from "kysely";

export const up = async (db: Kysely<unknown>, tableEnd: Expression<unknown>): Promise<void> => {
  await db.schema
    .createTable("idempotency")
    .ifNotExists()
    .addColumn("user_id", "text", (column) => column.notNull())
    .addColumn("key", "text", (column) => column.notNull())
    .addColumn("request", "text")
    .addColumn("status", "integer")
    .addColumn("body", "text")
    .addColumn("created_at", "text", (column) => column.notNull())
    .addPrimaryKeyConstraint("idempotency_pk", ["user_id", "key"])
    .modifyEnd(tableEnd)
    .execute();
  await db.schema
    .createIndex("idempotency_created_at")
    .ifNotExists()
    .on("idempotency")
    .column("created_at")
    .execute();
};
