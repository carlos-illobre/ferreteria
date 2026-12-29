// RF-VE-08: what is given back of a payment when an account sale it paid is voided or returned, by business day; and
// RF-VE-09, finding the sales voided on a day, whose money leaves its cash. It adds a table and an index (ADR-0021 §3).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("account_refund")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("payment_id", "text", (column) =>
      column.notNull().references("account_payment.id").onDelete("cascade"),
    )
    .addColumn("sale_id", "text", (column) => column.notNull().references("sale.id"))
    .addColumn("amount_cents", "integer", (column) => column.notNull())
    .addColumn("created_at", "text", (column) => column.notNull())
    .addColumn("day", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  for (const column of ["payment_id", "sale_id", "day"])
    await db.schema.createIndex(`account_refund_${column}`).on("account_refund").column(column).execute();
  // Only the voided ones: over all of them SQLite would take it for the sales of a range that are not voided (RNF-20).
  await db.schema
    .createIndex("sale_voided_at")
    .on("sale")
    .column("voided_at")
    .where("voided_at" as never, "is not", null)
    .execute();
};
