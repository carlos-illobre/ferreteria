// The notices table (ADR-0056 §2 and §5): created only if it is missing, so a host that already has it (Ferrebress,
// from its own earlier migration) keeps it as it is. Text columns only; the host's tableEnd makes it strict where
// the engine needs it.
import type { Expression, Kysely } from "kysely";

export const up = async (db: Kysely<unknown>, tableEnd: Expression<unknown>): Promise<void> => {
  await db.schema
    .createTable("permission_notice")
    .ifNotExists()
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("kind", "text", (column) => column.notNull())
    .addColumn("params", "text", (column) => column.notNull())
    .addColumn("created_at", "text", (column) => column.notNull())
    .modifyEnd(tableEnd)
    .execute();
};
