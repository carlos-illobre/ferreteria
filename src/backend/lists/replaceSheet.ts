// RF-LP-18, ADR-0025 §5: only the last imported sheet of each supplier is kept. The imported one becomes the
// supplier's sheet in force (it keeps the row it had while it waited, RF-LP-04) and the previous
// one is deleted; its file goes once no sheet names it (returned, to delete after the transaction).
import type { Transaction } from "kysely";
import type { Database } from "@backend/db/schema";
import type { SheetWithFile, VatSource } from "@backend/db/tables/lists";
import type { ReadSheet } from "./apart/jobTypes";

// The row it has since it was uploaded.
export interface ImportedSheet {
  id: string;
  fileHash: string;
  fileName: string;
}

// RF-LP-21 RF-LP-22: how a list was checked and what was left out of it, kept with its sheet.
export interface CheckedSheet extends Pick<
  ReadSheet,
  "secondBy" | "differenceCount" | "unread" | "kept" | "looseTexts"
> {
  cellCount: number;
  gone: { code: string; name: string }[];
}

export interface SheetFacts {
  supplierId: string;
  parserId: string;
  productCount: number;
  offerCount: number;
  vat: { isWithVat: boolean; source: VatSource };
  // null: an old reader read it.
  recipeId: string | null;
  checked: CheckedSheet;
  now: Date;
}

interface StoredFile {
  file_hash: string | null;
  file_kind: string;
}

// A sheet in force may have lost its file (RF-CF-07): it has none to delete.
const storedNames = (files: StoredFile[], kept: Set<string>): string[] =>
  files.flatMap(({ file_hash, file_kind }) =>
    file_hash === null || kept.has(file_hash) ? [] : [`${file_hash}.${file_kind}`],
  );

const keepNew = async (trx: Transaction<Database>, id: string, facts: SheetFacts): Promise<void> => {
  const { supplierId, parserId, now, vat } = facts;
  const { numUpdatedRows } = await trx
    .updateTable("supplier_sheet")
    .set({
      ...{ supplier_id: supplierId, state: "current", parser_id: parserId, imported_at: now.toISOString() },
      ...{ product_count: facts.productCount, offer_count: facts.offerCount, recipe_id: facts.recipeId },
      ...{ is_with_vat: vat.isWithVat ? 1 : 0, vat_source: vat.source },
      checked: JSON.stringify(facts.checked),
    })
    .where("id", "=", id)
    .executeTakeFirst();
  // Taken out meanwhile: nothing of it is left in force without its sheet.
  if (!numUpdatedRows) throw new Error("The sheet is not there any more: nothing was imported.");
};

// Returns the stored names of the files no sheet uses any more.
export const replaceSheet = async (
  trx: Transaction<Database>,
  sheet: ImportedSheet,
  facts: SheetFacts,
): Promise<string[]> => {
  const previous = await trx
    .selectFrom("supplier_sheet")
    .select(["id", "file_hash", "file_kind"])
    .where("supplier_id", "=", facts.supplierId)
    .where("state", "=", "current")
    .execute();
  const ids = previous.map(({ id }) => id);
  if (ids.length) {
    await trx.deleteFrom("sheet_path").where("sheet_id", "in", ids).execute();
    await trx.deleteFrom("supplier_sheet").where("id", "in", ids).execute();
  }
  await keepNew(trx, sheet.id, facts);
  const used = await trx
    .selectFrom("supplier_sheet")
    .select("file_hash")
    .where("file_hash", "in", [sheet.fileHash, ...previous.flatMap(({ file_hash }) => file_hash ?? [])])
    .$narrowType<SheetWithFile>()
    .execute();
  return storedNames(previous, new Set(used.map(({ file_hash }) => file_hash)));
};
