// RF-GE-10, ADR-0034 §1: the photos kept as examples for the AI test while no provider is chosen: waiting for the
// screen to confirm them (answer null), then with what was confirmed, their correct answer.
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("ai_example")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("kind", "text", (column) => column.notNull())
    .addColumn("answer", "text")
    .addColumn("created_at", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
};
