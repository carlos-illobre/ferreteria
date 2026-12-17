// CU-04 RF-LP-07 RF-LP-08 P-12b: Historial de precios: every import of every supplier, newest first, compared with
// the supplier's previous one; the changes of the one opened (the one asked for, from Planillas, or the newest);
// and the suppliers to filter by.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { PriceImport } from "@shared/lists/types";
import type { HistoryData } from "@shared/price-history/types";
import { changesOf } from "./changesOf";
import { importedWhen } from "@backend/app/importedWhen";

const importsOf = async (db: Kysely<Database>, now: Date): Promise<PriceImport[]> => {
  const rows = await db
    .selectFrom("list_import")
    .innerJoin("supplier", "supplier.id", "list_import.supplier_id")
    .selectAll("list_import")
    .select("supplier.name as supplier")
    .orderBy("list_import.imported_at", "desc")
    .orderBy("list_import.id", "desc")
    .execute();
  return rows.map((row) => ({
    id: row.id,
    supplier: row.supplier,
    file: row.file_name,
    importedAt: importedWhen(row.imported_at, now),
    productCount: row.product_count,
    newCount: row.new_count,
    upCount: row.up_count,
    downCount: row.down_count,
    goneCount: row.gone_count,
    averageChange: row.average_change_e2 === null ? null : row.average_change_e2 / 100,
  }));
};

export const historyData = async (
  db: Kysely<Database>,
  now: Date,
  wanted: string | null,
): Promise<HistoryData> => {
  const imports = await importsOf(db, now);
  const open = imports.find(({ id }) => id === wanted) ?? imports[0];
  const suppliers = await db.selectFrom("supplier").select("name").orderBy("name").execute();
  return {
    imports,
    changes: open ? { [open.id]: await changesOf(db, open.id) } : {},
    suppliers: suppliers.map(({ name }) => name),
  };
};
