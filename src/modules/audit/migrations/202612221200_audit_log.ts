// The audit log's tables (ADR-0050 §4, RF-AU-22): the entries, their changes and targets, and the chain's head,
// which starts at seq 0 with a hash of zeros. Text and integer columns only; the host's tableEnd makes them strict
// where the engine needs it.
import type { Expression, Kysely } from "kysely";
import type { AuditTables } from "../server/tables";

const createEntry = async (db: Kysely<unknown>, tableEnd: Expression<unknown>): Promise<void> => {
  await db.schema
    .createTable("audit_entry")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("seq", "integer", (column) => column.notNull().unique())
    .addColumn("at", "text", (column) => column.notNull())
    .addColumn("user_id", "text", (column) => column.notNull())
    .addColumn("session_ref", "text")
    .addColumn("device", "text")
    .addColumn("ip", "text")
    .addColumn("route", "text", (column) => column.notNull())
    .addColumn("type", "text", (column) => column.notNull())
    .addColumn("type_group", "text", (column) => column.notNull())
    .addColumn("device_at", "text")
    .addColumn("reasons", "text", (column) => column.notNull())
    .addColumn("outcome", "text", (column) => column.notNull())
    .addColumn("outcome_code", "text")
    .addColumn("summary", "text")
    .addColumn("prev_hash", "text", (column) => column.notNull())
    .addColumn("hash", "text", (column) => column.notNull())
    .modifyEnd(tableEnd)
    .execute();
  await db.schema.createIndex("audit_entry_at").on("audit_entry").column("at").execute();
  await db.schema.createIndex("audit_entry_user_at").on("audit_entry").columns(["user_id", "at"]).execute();
  await db.schema.createIndex("audit_entry_type").on("audit_entry").column("type").execute();
  await db.schema.createIndex("audit_entry_type_group").on("audit_entry").column("type_group").execute();
};

const createChangesAndTargets = async (db: Kysely<unknown>, tableEnd: Expression<unknown>): Promise<void> => {
  await db.schema
    .createTable("audit_change")
    .addColumn("entry_id", "text", (column) => column.notNull().references("audit_entry.id"))
    .addColumn("position", "integer", (column) => column.notNull())
    .addColumn("table_name", "text", (column) => column.notNull())
    .addColumn("record_key", "text", (column) => column.notNull())
    .addColumn("kind", "text", (column) => column.notNull())
    .addColumn("fields", "text", (column) => column.notNull())
    .addPrimaryKeyConstraint("audit_change_pk", ["entry_id", "position"])
    .modifyEnd(tableEnd)
    .execute();
  await db.schema
    .createTable("audit_target")
    .addColumn("entry_id", "text", (column) => column.notNull().references("audit_entry.id"))
    .addColumn("kind", "text", (column) => column.notNull())
    .addColumn("target_id", "text", (column) => column.notNull())
    .addColumn("name_then", "text")
    .addPrimaryKeyConstraint("audit_target_pk", ["entry_id", "kind", "target_id"])
    .modifyEnd(tableEnd)
    .execute();
  // The «Hecho a» filter.
  await db.schema
    .createIndex("audit_target_kind_id")
    .on("audit_target")
    .columns(["kind", "target_id"])
    .execute();
};

export const up = async (db: Kysely<unknown>, tableEnd: Expression<unknown>): Promise<void> => {
  await createEntry(db, tableEnd);
  await createChangesAndTargets(db, tableEnd);
  await db.schema
    .createTable("audit_head")
    .addColumn("seq", "integer", (column) => column.notNull())
    .addColumn("hash", "text", (column) => column.notNull())
    .addColumn("pruned_seq", "integer", (column) => column.notNull())
    .addColumn("pruned_hash", "text", (column) => column.notNull())
    .modifyEnd(tableEnd)
    .execute();
  const start = "0".repeat(64);
  await (db as unknown as Kysely<AuditTables>)
    .insertInto("audit_head")
    .values({ seq: 0, hash: start, pruned_seq: 0, pruned_hash: start })
    .execute();
};
