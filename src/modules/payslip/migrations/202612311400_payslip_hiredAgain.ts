// RF-RS-09: whoever left and is hired again is loaded again with the same CUIL: it is no longer once in each business for the
// table, only for who works there at the same time (saveEmployee). No engine takes a constraint off a table the same way, so the
// employees are made again without it and, with them, the tables that name them; every row stays as it was.
import type { ColumnDefinitionBuilder, CreateTableBuilder, Expression, Kysely } from "kysely";

type Column = (column: ColumnDefinitionBuilder) => ColumnDefinitionBuilder;
type Columns = Record<string, ["text" | "integer", Column?]>;

const key: Column = (column) => column.primaryKey();
const needed: Column = (column) => column.notNull();
const of =
  (table: string): Column =>
  (column) =>
    column.notNull().references(`${table}.id`);
const texts = (...names: string[]): Columns =>
  Object.fromEntries(names.map((name) => [name, ["text", needed]]));
const maybes = (...names: string[]): Columns => Object.fromEntries(names.map((name) => [name, ["text"]]));
const written: Columns = { version: ["integer", needed], ...texts("updated_at", "updated_by") };

const employee: Columns = {
  ...{ id: ["text", key], business_id: ["text", of("payslip_business")] },
  ...texts("file", "name", "tax_id", "started_on"),
  ...{ ...maybes("left_on", "email"), ...written },
};
const receipt: Columns = {
  ...{ id: ["text", key], employee_id: ["text", of("payslip_employee_copy")] },
  ...{ business_id: ["text", of("payslip_business")], ...texts("month", "kind", "status") },
  replaces_id: ["text", (column) => column.references("payslip_receipt_copy.id")],
  ...{ ...texts("news", "amounts", "corrections", "worked"), ...maybes("approved_at", "approved_by") },
  ...{ number: ["integer"], ...maybes("issued_on", "issued_at", "issued_by", "sheet", "logo", "pdf") },
  ...{ ...maybes("signed_on", "voided_at", "voided_by", "void_reason", "voided_pdf"), ...written },
};
const phone: Columns = {
  ...{ id: ["text", key], employee_id: ["text", of("payslip_employee_copy")], ...texts("public_key") },
  ...{ counter: ["integer", needed], ...texts("transports", "linked_at", "linked_by") },
};
const link: Columns = {
  ...{ id: ["text", key], receipt_id: ["text", of("payslip_receipt_copy")] },
  token_hash: ["text", (column) => column.notNull().unique()],
  ...{ ...maybes("mail_id"), ...texts("made_at", "expires_at"), ...maybes("opened_at", "ended_at") },
};

const tables: Record<string, Columns> = {
  ...{ payslip_employee: employee, payslip_receipt: receipt },
  ...{ payslip_phone: phone, payslip_link: link },
};

const copy = async (db: Kysely<unknown>, name: string, tableEnd: Expression<unknown>): Promise<void> => {
  const columns = tables[name] as Columns;
  let table: CreateTableBuilder<string, string> = db.schema.createTable(`${name}_copy`);
  for (const [column, [type, build = (one: ColumnDefinitionBuilder) => one]] of Object.entries(columns))
    table = table.addColumn(column, type, build);
  // A number is of one receipt of its business for good.
  if (name === "payslip_receipt")
    table = table.addUniqueConstraint("payslip_receipt_business_number", ["business_id", "number"]);
  await table.modifyEnd(tableEnd).execute();
  const rows = db as unknown as Kysely<Record<"rows" | "copy", Record<"id", string>>>;
  // Every column of the table, by its name: «id» stands for them in the types.
  const names = Object.keys(columns) as "id"[];
  await rows
    .insertInto(`${name}_copy` as "copy")
    .columns(names)
    .expression(rows.selectFrom(name as "rows").select(names))
    .execute();
};

const indexes = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createIndex("payslip_receipt_current")
    .on("payslip_receipt")
    .columns(["employee_id", "month", "kind"])
    .unique()
    .where("status" as never, "!=", "voided")
    .execute();
  await db.schema.createIndex("payslip_phone_employee").on("payslip_phone").column("employee_id").execute();
  await db.schema.createIndex("payslip_link_receipt").on("payslip_link").column("receipt_id").execute();
};

export const up = async (db: Kysely<unknown>, tableEnd: Expression<unknown>): Promise<void> => {
  const names = Object.keys(tables);
  for (const name of names) await copy(db, name, tableEnd);
  // First the ones that name another.
  for (const name of names.toReversed()) await db.schema.dropTable(name).execute();
  for (const name of names) await db.schema.alterTable(`${name}_copy`).renameTo(name).execute();
  await indexes(db);
};
