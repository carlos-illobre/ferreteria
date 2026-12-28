// ADR-0060 §3 and §5: the keys given (one per sign-in), what arrived with each one, and what waits for someone to decide.
// Text and integer columns only; the host's tableEnd makes them strict where the engine needs it.
import type { Expression, Kysely } from "kysely";

const keys = (db: Kysely<unknown>, tableEnd: Expression<unknown>): Promise<void> =>
  db.schema
    .createTable("offline_key")
    .addColumn("id", "text", (column) => column.primaryKey().notNull())
    .addColumn("user_id", "text", (column) => column.notNull())
    .addColumn("sign_in", "text", (column) => column.notNull().unique())
    .addColumn("secret", "text", (column) => column.notNull())
    .addColumn("created_at", "text", (column) => column.notNull())
    .addColumn("last_done_at", "text")
    .addColumn("closed_at", "text")
    .modifyEnd(tableEnd)
    .execute();

const entries = (db: Kysely<unknown>, tableEnd: Expression<unknown>): Promise<void> =>
  db.schema
    .createTable("offline_entry")
    .addColumn("key_id", "text", (column) => column.notNull())
    .addColumn("position", "integer", (column) => column.notNull())
    .addColumn("operation_id", "text")
    .addColumn("print", "text", (column) => column.notNull())
    .addColumn("result", "text", (column) => column.notNull())
    .addColumn("answer", "text", (column) => column.notNull())
    .addColumn("arrived_at", "text", (column) => column.notNull())
    .addPrimaryKeyConstraint("offline_entry_pk", ["key_id", "position"])
    .modifyEnd(tableEnd)
    .execute();

const reviews = (db: Kysely<unknown>, tableEnd: Expression<unknown>): Promise<void> =>
  db.schema
    .createTable("offline_review")
    .addColumn("id", "text", (column) => column.primaryKey().notNull())
    .addColumn("user_id", "text", (column) => column.notNull())
    .addColumn("operation", "text", (column) => column.notNull())
    .addColumn("done_at", "text", (column) => column.notNull())
    .addColumn("is_exact", "integer", (column) => column.notNull())
    .addColumn("reasons", "text", (column) => column.notNull())
    .addColumn("arrived_at", "text", (column) => column.notNull())
    .addColumn("decided_at", "text")
    .addColumn("decision", "text")
    .modifyEnd(tableEnd)
    .execute();

export const up = async (db: Kysely<unknown>, tableEnd: Expression<unknown>): Promise<void> => {
  await keys(db, tableEnd);
  await entries(db, tableEnd);
  await db.schema
    .createIndex("offline_entry_operation")
    .unique()
    .on("offline_entry")
    .column("operation_id")
    .execute();
  await reviews(db, tableEnd);
  await db.schema
    .createIndex("offline_review_user")
    .on("offline_review")
    .columns(["user_id", "decided_at"])
    .execute();
};
