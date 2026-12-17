// Each start of the server and its orderly stop (ADR-0024 §3): a run without a stop that is not the last one
// ended in a crash, from its last request served until the next start (RNF-20 downtime.restore).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("server_run")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("started_at", "text", (column) => column.notNull())
    .addColumn("last_request_at", "text", (column) => column.notNull())
    .addColumn("stopped_at", "text")
    .modifyEnd(strictTable())
    .execute();
};
