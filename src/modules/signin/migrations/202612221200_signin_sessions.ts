// The sessions and the phone's passkeys (ADR-0053 §5, ADR-0031 §2–3), each with its index by user_id (removing an
// account ends both, ADR-0031 §5). Only where they are missing: a host that already had them keeps its own (with
// their foreign keys) and its rows. Text and integer columns only; the host's tableEnd makes them strict where the
// engine needs it.
import type { Expression, Kysely } from "kysely";

export const up = async (db: Kysely<unknown>, tableEnd: Expression<unknown>): Promise<void> => {
  await db.schema
    .createTable("session")
    .ifNotExists()
    .addColumn("token_hash", "text", (column) => column.primaryKey())
    .addColumn("user_id", "text", (column) => column.notNull())
    .addColumn("device", "text", (column) => column.notNull())
    .addColumn("expires_at", "text", (column) => column.notNull())
    .addColumn("unlocked_until", "text", (column) => column.notNull())
    .addColumn("created_at", "text", (column) => column.notNull())
    .addColumn("confirmed_until", "text")
    .modifyEnd(tableEnd)
    .execute();
  await db.schema.createIndex("session_user_id").ifNotExists().on("session").column("user_id").execute();
  await db.schema
    .createTable("passkey")
    .ifNotExists()
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("user_id", "text", (column) => column.notNull())
    .addColumn("public_key", "text", (column) => column.notNull())
    .addColumn("counter", "integer", (column) => column.notNull())
    .addColumn("transports", "text", (column) => column.notNull())
    .addColumn("created_at", "text", (column) => column.notNull())
    .modifyEnd(tableEnd)
    .execute();
  await db.schema.createIndex("passkey_user_id").ifNotExists().on("passkey").column("user_id").execute();
};
