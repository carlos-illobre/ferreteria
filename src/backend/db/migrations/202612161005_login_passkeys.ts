// Ingreso (CU-01, ADR-0031 §3–5): when each user was last seen, removed users kept for what they did
// (ADR-0023 §6), the phone's passkeys and the computer's one-use QR codes.
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  // One column per statement: SQLite adds them one at a time.
  await db.schema.alterTable("authorized_user").addColumn("last_seen_at", "text").execute();
  await db.schema.alterTable("authorized_user").addColumn("removed_at", "text").execute();
  await db.schema
    .createTable("passkey")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("user_id", "text", (column) =>
      column.notNull().references("authorized_user.id").onDelete("cascade"),
    )
    .addColumn("public_key", "text", (column) => column.notNull())
    .addColumn("counter", "integer", (column) => column.notNull())
    .addColumn("transports", "text", (column) => column.notNull())
    .addColumn("created_at", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db.schema.createIndex("passkey_user_id").on("passkey").column("user_id").execute();
  await db.schema
    .createTable("login_code")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("secret_hash", "text", (column) => column.notNull())
    .addColumn("user_id", "text", (column) => column.references("authorized_user.id").onDelete("cascade"))
    .addColumn("expires_at", "text", (column) => column.notNull())
    .addColumn("created_at", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
};
