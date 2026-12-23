// The public settings of Administración (RF-CF-16, ADR-0049 §4): the Privacidad email and the readers' requests
// project, as text (param keeps only numbers). An empty value is one taken out on purpose: env no longer fills it.
// A new table: it adds (ADR-0021 §3).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("public_setting")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("value", "text", (column) => column.notNull())
    .addColumn("updated_at", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
};
