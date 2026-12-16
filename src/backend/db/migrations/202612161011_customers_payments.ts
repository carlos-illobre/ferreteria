// Payments to customer accounts by business day (RF-CC-03, ADR-0039 §3) and what each paid of every account
// sale, oldest first (RF-CC-05).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("account_payment")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("customer_id", "text", (column) => column.notNull().references("customer.id"))
    .addColumn("amount_cents", "integer", (column) => column.notNull())
    .addColumn("payment_method", "text", (column) => column.notNull())
    .addColumn("created_at", "text", (column) => column.notNull())
    .addColumn("day", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db.schema.createIndex("account_payment_day").on("account_payment").column("day").execute();
  await db.schema
    .createIndex("account_payment_customer_id")
    .on("account_payment")
    .column("customer_id")
    .execute();
  await db.schema
    .createTable("account_imputation")
    .addColumn("payment_id", "text", (column) =>
      column.notNull().references("account_payment.id").onDelete("cascade"),
    )
    .addColumn("sale_id", "text", (column) => column.notNull().references("sale.id"))
    .addColumn("amount_cents", "integer", (column) => column.notNull())
    .addColumn("is_settled", "integer", (column) => column.notNull())
    .addPrimaryKeyConstraint("account_imputation_pk", ["payment_id", "sale_id"])
    .modifyEnd(strictTable())
    .execute();
  await db.schema
    .createIndex("account_imputation_sale_id")
    .on("account_imputation")
    .column("sale_id")
    .execute();
};
