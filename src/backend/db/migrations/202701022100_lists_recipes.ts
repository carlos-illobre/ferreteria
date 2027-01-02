// RF-LP-02 RF-LP-20 RF-LP-21 RF-LP-22 ADR-0067 §3 §7: the recipes that read the suppliers' lists, with their versions and what people said
// of each format; the path of a sheet that is not imported yet; on a sheet, which recipe read it and how it was checked; on an import,
// which file it was and its day; on a product, where its row is and whether its price is still the one of a list before.
// It only adds, and null is what the version before writes (ADR-0021 §3).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

const addColumns = async (
  db: Kysely<unknown>,
  table: string,
  [type, names]: ["text" | "integer", string[]],
): Promise<void> => {
  for (const name of names) await db.schema.alterTable(table).addColumn(name, type).execute();
};

const createRecipes = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("list_recipe")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("format_id", "text", (column) => column.notNull())
    .addColumn("version", "integer", (column) => column.notNull())
    .addColumn("state", "text", (column) => column.notNull())
    .addColumn("recipe", "text", (column) => column.notNull())
    .addColumn("second", "text")
    .addColumn("rulings", "text", (column) => column.notNull())
    .addColumn("told", "text", (column) => column.notNull())
    .addColumn("model", "text")
    .addColumn("created_at", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db.schema
    .createIndex("list_recipe_version")
    .unique()
    .on("list_recipe")
    .columns(["format_id", "version"])
    .execute();
};

const createPaths = (db: Kysely<unknown>): Promise<void> =>
  db.schema
    .createTable("sheet_path")
    .addColumn("sheet_id", "text", (column) => column.primaryKey())
    .addColumn("step", "text", (column) => column.notNull())
    .addColumn("shown", "text", (column) => column.notNull())
    .addColumn("work", "text", (column) => column.notNull())
    .addColumn("round", "integer", (column) => column.notNull())
    .addColumn("user_id", "text")
    .addColumn("updated_at", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await createRecipes(db);
  await createPaths(db);
  await addColumns(db, "supplier_sheet", ["text", ["recipe_id", "checked"]]);
  await addColumns(db, "list_import", ["text", ["file_hash", "list_day"]]);
  await addColumns(db, "product", ["integer", ["list_row"]]);
  await addColumns(db, "product", ["text", ["list_cells"]]);
  await db.schema
    .alterTable("product")
    .addColumn("is_price_kept", "integer", (column) => column.notNull().defaultTo(0))
    .execute();
};
