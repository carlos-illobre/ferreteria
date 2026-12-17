// CU-04 P-12, RF-LP-07: what Planillas shows: the lists in force and the files waiting, the past imports (all but
// the last of each supplier, newest first), what the last import changed (CU-04 step 5) and the VAT question a
// waiting sheet has (RF-LP-06).
import type { Kysely, Selectable } from "kysely";
import type { Database } from "@backend/db/schema";
import type { ImportSummary, ListsData, PriceImport } from "@shared/lists/types";
import { importedWhen } from "@backend/app/importedWhen";
import { summaryDay } from "./summaryDay";
import { supplierLists } from "./supplierLists";
import { waitingVat } from "./waitingVat";

type ImportRow = Selectable<Database["list_import"]> & { supplier: string };

// The ones that rose the most, shown in the summary.
const topCount = 4;

const pastOf = (row: ImportRow, now: Date): PriceImport => ({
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
});

const topRises = async (db: Kysely<Database>, importId: string): Promise<ImportSummary["topRises"]> => {
  const rises = await db
    .selectFrom("list_price_change")
    .innerJoin("product", "product.id", "list_price_change.product_id")
    .select(["product.id", "product.name", "product.code", "before_e4", "now_e4"])
    .where("import_id", "=", importId)
    .whereRef("now_e4", ">", "before_e4")
    .$narrowType<{ before_e4: number; now_e4: number; code: string }>()
    .execute();
  return rises
    .sort((one, other) => other.now_e4 / other.before_e4 - one.now_e4 / one.before_e4)
    .slice(0, topCount)
    .map((rise) => ({
      name: rise.name,
      code: rise.code,
      before: rise.before_e4 / 10_000,
      now: rise.now_e4 / 10_000,
      productId: rise.id,
    }));
};

const summaryOf = async (db: Kysely<Database>, last: ImportRow, now: Date): Promise<ImportSummary> => ({
  supplier: last.supplier,
  when: summaryDay(last.day, now),
  newCount: last.new_count,
  changedCount: last.up_count + last.down_count,
  upCount: last.up_count,
  goneCount: last.gone_count,
  unreadCount: last.unread_count,
  averageChange: last.average_change_e2 === null ? null : last.average_change_e2 / 100,
  topRises: await topRises(db, last.id),
});

export const listsData = async (db: Kysely<Database>, filesDir: string, now: Date): Promise<ListsData> => {
  const imports = await db
    .selectFrom("list_import")
    .innerJoin("supplier", "supplier.id", "list_import.supplier_id")
    .selectAll("list_import")
    .select("supplier.name as supplier")
    .orderBy("list_import.imported_at", "desc")
    .orderBy("list_import.id", "desc")
    .execute();
  const seen = new Set<string>();
  // Newest first: a supplier already seen has a newer one in force.
  const isPast = ({ supplier_id }: ImportRow): boolean => seen.has(supplier_id) || !seen.add(supplier_id);
  const [last] = imports;
  return {
    lists: await supplierLists(db, now),
    pastImports: imports.filter(isPast).map((row) => pastOf(row, now)),
    lastImport: last ? await summaryOf(db, last, now) : null,
    vatQuestion: await waitingVat(db, filesDir),
  };
};
