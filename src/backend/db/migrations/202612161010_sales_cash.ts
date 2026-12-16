// Ventas del día y caja (CU-10): returns with their reason (RF-VE-08), the cash register of each business
// day with who opened and closed it (RF-VE-09, RF-VE-13, ADR-0023 §6) and what was counted by payment method.
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

const createReturns = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("sale_return")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("sale_id", "text", (column) => column.notNull().references("sale.id"))
    .addColumn("reason", "text", (column) => column.notNull())
    .addColumn("amount_cents", "integer", (column) => column.notNull())
    .addColumn("created_at", "text", (column) => column.notNull())
    .addColumn("day", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db.schema.createIndex("sale_return_day").on("sale_return").column("day").execute();
  await db.schema.createIndex("sale_return_sale_id").on("sale_return").column("sale_id").execute();
  await db.schema
    .createTable("sale_return_line")
    .addColumn("return_id", "text", (column) =>
      column.notNull().references("sale_return.id").onDelete("cascade"),
    )
    .addColumn("sale_line_id", "text", (column) => column.notNull().references("sale_line.id"))
    .addColumn("quantity_milli", "integer", (column) => column.notNull())
    .addPrimaryKeyConstraint("sale_return_line_pk", ["return_id", "sale_line_id"])
    .modifyEnd(strictTable())
    .execute();
};

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await createReturns(db);
  await db.schema
    .createTable("cash_register")
    .addColumn("day", "text", (column) => column.primaryKey())
    .addColumn("opened_at", "text", (column) => column.notNull())
    .addColumn("opened_by", "text", (column) => column.notNull().references("authorized_user.id"))
    .addColumn("change_cents", "integer", (column) => column.notNull())
    .addColumn("closed_at", "text")
    .addColumn("closed_by", "text", (column) => column.references("authorized_user.id"))
    .modifyEnd(strictTable())
    .execute();
  await db.schema
    .createTable("cash_count")
    .addColumn("day", "text", (column) => column.notNull().references("cash_register.day"))
    .addColumn("payment_method", "text", (column) => column.notNull())
    .addColumn("expected_cents", "integer", (column) => column.notNull())
    .addColumn("counted_cents", "integer", (column) => column.notNull())
    .addPrimaryKeyConstraint("cash_count_pk", ["day", "payment_method"])
    .modifyEnd(strictTable())
    .execute();
};
