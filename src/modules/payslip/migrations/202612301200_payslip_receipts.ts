// The receipts of each month with their states (ADR-0061 §4, RF-RS-25 to RF-RS-31, RF-RS-44), a business's first month here
// (RF-RS-30) and where it pays (RF-RS-66). Of one employee, month and kind only one counts at a time, and a number is of one receipt of its business for good.
import type { Expression, Kysely } from "kysely";

const receipts = async (db: Kysely<unknown>, tableEnd: Expression<unknown>): Promise<void> => {
  await db.schema
    .createTable("payslip_receipt")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("employee_id", "text", (column) => column.notNull().references("payslip_employee.id"))
    .addColumn("business_id", "text", (column) => column.notNull().references("payslip_business.id"))
    .addColumn("month", "text", (column) => column.notNull())
    .addColumn("kind", "text", (column) => column.notNull())
    .addColumn("status", "text", (column) => column.notNull())
    .addColumn("replaces_id", "text", (column) => column.references("payslip_receipt.id"))
    .addColumn("news", "text", (column) => column.notNull())
    .addColumn("amounts", "text", (column) => column.notNull())
    .addColumn("corrections", "text", (column) => column.notNull())
    .addColumn("worked", "text", (column) => column.notNull())
    .addColumn("approved_at", "text")
    .addColumn("approved_by", "text")
    .addColumn("number", "integer")
    .addColumn("issued_on", "text")
    .addColumn("issued_at", "text")
    .addColumn("issued_by", "text")
    .addColumn("sheet", "text")
    .addColumn("logo", "text")
    .addColumn("pdf", "text")
    .addColumn("signed_on", "text")
    .addColumn("voided_at", "text")
    .addColumn("voided_by", "text")
    .addColumn("void_reason", "text")
    .addColumn("voided_pdf", "text")
    .addColumn("version", "integer", (column) => column.notNull())
    .addColumn("updated_at", "text", (column) => column.notNull())
    .addColumn("updated_by", "text", (column) => column.notNull())
    .addUniqueConstraint("payslip_receipt_number", ["business_id", "number"])
    .modifyEnd(tableEnd)
    .execute();
};

export const up = async (db: Kysely<unknown>, tableEnd: Expression<unknown>): Promise<void> => {
  await db.schema.alterTable("payslip_business").addColumn("first_month", "text").execute();
  await db.schema.alterTable("payslip_business").addColumn("payment_place", "text").execute();
  await receipts(db, tableEnd);
  await db.schema
    .createIndex("payslip_receipt_current")
    .on("payslip_receipt")
    .columns(["employee_id", "month", "kind"])
    .unique()
    .where("status" as never, "!=", "voided")
    .execute();
};
