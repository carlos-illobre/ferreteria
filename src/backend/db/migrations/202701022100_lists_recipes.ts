// RF-LP-02 RF-LP-20 ADR-0067 §3: the recipes that read the suppliers' lists, with their versions; on a sheet, what it waits for before
// it is imported, which recipe read it and how that compares with the old reader; on an import, which file it was and its day.
// It only adds, and null is what the version before writes (ADR-0021 §3).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

const addTexts = async (db: Kysely<unknown>, table: string, names: string[]): Promise<void> => {
  for (const name of names) await db.schema.alterTable(table).addColumn(name, "text").execute();
};

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("list_recipe")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("format_id", "text", (column) => column.notNull())
    .addColumn("version", "integer", (column) => column.notNull())
    .addColumn("state", "text", (column) => column.notNull())
    .addColumn("recipe", "text", (column) => column.notNull())
    .addColumn("columns", "text", (column) => column.notNull())
    .addColumn("answers", "text", (column) => column.notNull())
    .addColumn("test_result", "text")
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
  await addTexts(db, "supplier_sheet", ["recipe_id", "wait", "sure", "control"]);
  await addTexts(db, "list_import", ["file_hash", "list_day"]);
};
