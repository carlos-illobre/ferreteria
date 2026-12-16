// Saved answers of the actions for 24 h, by user and Idempotency-Key (ADR-0028 §6).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("idempotency")
    .addColumn("user_id", "text", (column) =>
      column.notNull().references("authorized_user.id").onDelete("cascade"),
    )
    .addColumn("key", "text", (column) => column.notNull())
    .addColumn("status", "integer")
    .addColumn("body", "text")
    .addColumn("created_at", "text", (column) => column.notNull())
    .addPrimaryKeyConstraint("idempotency_pk", ["user_id", "key"])
    .modifyEnd(strictTable())
    .execute();
  await db.schema.createIndex("idempotency_created_at").on("idempotency").column("created_at").execute();
};
