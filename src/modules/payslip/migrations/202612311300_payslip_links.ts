// RF-RS-67 to RF-RS-72 ADR-0063: the phones an employee opens their receipts with, and the links sent to open one. Of a link only its token's hash is
// kept. Text columns and a counter; the host's tableEnd makes them strict where the engine needs it.
import type { Expression, Kysely } from "kysely";

export const up = async (db: Kysely<unknown>, tableEnd: Expression<unknown>): Promise<void> => {
  await db.schema
    .createTable("payslip_phone")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("employee_id", "text", (column) => column.notNull().references("payslip_employee.id"))
    .addColumn("public_key", "text", (column) => column.notNull())
    .addColumn("counter", "integer", (column) => column.notNull())
    .addColumn("transports", "text", (column) => column.notNull())
    .addColumn("linked_at", "text", (column) => column.notNull())
    .addColumn("linked_by", "text", (column) => column.notNull())
    .modifyEnd(tableEnd)
    .execute();
  await db.schema.createIndex("payslip_phone_employee").on("payslip_phone").column("employee_id").execute();
  await db.schema
    .createTable("payslip_link")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("receipt_id", "text", (column) => column.notNull().references("payslip_receipt.id"))
    .addColumn("token_hash", "text", (column) => column.notNull().unique())
    .addColumn("mail_id", "text")
    .addColumn("made_at", "text", (column) => column.notNull())
    .addColumn("expires_at", "text", (column) => column.notNull())
    .addColumn("opened_at", "text")
    .addColumn("ended_at", "text")
    .modifyEnd(tableEnd)
    .execute();
  await db.schema.createIndex("payslip_link_receipt").on("payslip_link").column("receipt_id").execute();
};
