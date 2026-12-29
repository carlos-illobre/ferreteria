// The tables of businesses, employees, what the accountant fills in and the pay scales (ADR-0061 §3, RF-RS-07 to RF-RS-11,
// RF-RS-20, RF-RS-60). Text and integer columns only, no foreign key to the host's users.
import type { Expression, Kysely } from "kysely";

const people = async (db: Kysely<unknown>, tableEnd: Expression<unknown>): Promise<void> => {
  await db.schema
    .createTable("payslip_business")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("legal_name", "text", (column) => column.notNull())
    .addColumn("trade_name", "text")
    .addColumn("tax_id", "text", (column) => column.notNull().unique())
    .addColumn("address", "text", (column) => column.notNull())
    .addColumn("logo", "text")
    .addColumn("version", "integer", (column) => column.notNull())
    .addColumn("updated_at", "text", (column) => column.notNull())
    .addColumn("updated_by", "text", (column) => column.notNull())
    .modifyEnd(tableEnd)
    .execute();
  await db.schema
    .createTable("payslip_employee")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("business_id", "text", (column) => column.notNull().references("payslip_business.id"))
    .addColumn("file", "text", (column) => column.notNull())
    .addColumn("name", "text", (column) => column.notNull())
    .addColumn("tax_id", "text", (column) => column.notNull())
    .addColumn("started_on", "text", (column) => column.notNull())
    .addColumn("left_on", "text")
    .addColumn("email", "text")
    .addColumn("version", "integer", (column) => column.notNull())
    .addColumn("updated_at", "text", (column) => column.notNull())
    .addColumn("updated_by", "text", (column) => column.notNull())
    .addUniqueConstraint("payslip_employee_tax_id", ["business_id", "tax_id"])
    .modifyEnd(tableEnd)
    .execute();
};

// Rows are only added: the key has the version, so of two people writing the same one, only one can.
const filledIn = async (db: Kysely<unknown>, tableEnd: Expression<unknown>): Promise<void> => {
  await db.schema
    .createTable("payslip_setting")
    .addColumn("owner_id", "text", (column) => column.notNull())
    .addColumn("setting", "text", (column) => column.notNull())
    .addColumn("version", "integer", (column) => column.notNull())
    .addColumn("from_month", "text", (column) => column.notNull())
    .addColumn("until_month", "text")
    .addColumn("content", "text", (column) => column.notNull())
    .addColumn("source", "text", (column) => column.notNull())
    .addColumn("saved_at", "text", (column) => column.notNull())
    .addColumn("saved_by", "text", (column) => column.notNull())
    .addPrimaryKeyConstraint("payslip_setting_pk", ["owner_id", "setting", "version"])
    .modifyEnd(tableEnd)
    .execute();
  await db.schema
    .createTable("payslip_scale")
    .addColumn("version", "integer", (column) => column.notNull().primaryKey())
    .addColumn("content", "text", (column) => column.notNull())
    .addColumn("saved_at", "text", (column) => column.notNull())
    .addColumn("saved_by", "text", (column) => column.notNull())
    .modifyEnd(tableEnd)
    .execute();
};

export const up = async (db: Kysely<unknown>, tableEnd: Expression<unknown>): Promise<void> => {
  await people(db, tableEnd);
  await filledIn(db, tableEnd);
};
