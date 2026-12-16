// Fixed costs (CU-15, RF-RE-03): the recurring ones are created once a month by the daily task (ADR-0037 §2),
// listed by the day they were paid (ADR-0039 §3).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("fixed_cost")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("category", "text", (column) => column.notNull())
    .addColumn("name", "text", (column) => column.notNull())
    .addColumn("amount_cents", "integer", (column) => column.notNull())
    .addColumn("paid_day", "text")
    .addColumn("month", "text", (column) => column.notNull())
    .addColumn("is_recurring", "integer", (column) => column.notNull())
    .addColumn("recurring_from_id", "text", (column) => column.references("fixed_cost.id"))
    .addColumn("receipt_name", "text")
    .addColumn("created_at", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db.schema
    .createIndex("fixed_cost_recurring_month")
    .on("fixed_cost")
    .columns(["recurring_from_id", "month"])
    .unique()
    .execute();
  await db.schema.createIndex("fixed_cost_paid_day").on("fixed_cost").column("paid_day").execute();
};
