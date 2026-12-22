// RF-CF-07, RF-LP-18, ADR-0048 §4: a sheet in force whose file is missing (a database restored on a new machine)
// keeps its row, and with it its prices, without the file: file_hash may be null. SQLite cannot drop a NOT NULL, so
// the table is made again with its rows; kpi_catalog reads it, so it is made again too, as it was.
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

// Only what this migration reads, as it was when it was written.
interface Sources {
  supplier_sheet: { supplier_id: string | null; state: string };
  product: { id: string };
}

const columns = [
  "id",
  "supplier_id",
  "file_hash",
  "file_kind",
  "file_name",
  "state",
  "parser_id",
  "uploaded_at",
  "imported_at",
  "product_count",
  "offer_count",
  "is_with_vat",
  "vat_source",
  "parser_requested_at",
  "parser_request_state",
  "parser_issue_number",
] as const;

const createCopy = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("supplier_sheet_copy")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("supplier_id", "text", (column) => column.references("supplier.id"))
    .addColumn("file_hash", "text")
    .addColumn("file_kind", "text", (column) => column.notNull())
    .addColumn("file_name", "text", (column) => column.notNull())
    .addColumn("state", "text", (column) => column.notNull())
    .addColumn("parser_id", "text")
    .addColumn("uploaded_at", "text", (column) => column.notNull())
    .addColumn("imported_at", "text")
    .addColumn("product_count", "integer", (column) => column.notNull())
    .addColumn("offer_count", "integer", (column) => column.notNull())
    .addColumn("is_with_vat", "integer")
    .addColumn("vat_source", "text")
    .addColumn("parser_requested_at", "text")
    .addColumn("parser_request_state", "text")
    .addColumn("parser_issue_number", "integer")
    .modifyEnd(strictTable())
    .execute();
};

// As 202612171501_app_kpiViews made it.
const catalog = (db: Kysely<Sources>) =>
  db.selectNoFrom((eb) => [
    eb.selectFrom("product").select(eb.fn.countAll<number>().as("n")).as("products"),
    eb
      .selectFrom("supplier_sheet")
      .where("state", "=", "current")
      .select((sheet) => sheet.fn.count<number>("supplier_id").distinct().as("n"))
      .as("suppliers_with_list"),
  ]);

export const up = async (unknownDb: Kysely<unknown>): Promise<void> => {
  const db = unknownDb as unknown as Kysely<Record<string, Record<(typeof columns)[number], unknown>>>;
  await createCopy(unknownDb);
  await db
    .insertInto("supplier_sheet_copy")
    .columns(columns)
    .expression(db.selectFrom("supplier_sheet").select(columns))
    .execute();
  await db.schema.dropView("kpi_catalog").execute();
  await db.schema.dropTable("supplier_sheet").execute();
  await db.schema.alterTable("supplier_sheet_copy").renameTo("supplier_sheet").execute();
  await db.schema
    .createView("kpi_catalog")
    .as(catalog(unknownDb as Kysely<Sources>))
    .execute();
};
