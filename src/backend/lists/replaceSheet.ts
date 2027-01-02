// RF-LP-18, ADR-0025 §5: only the last imported sheet of each supplier is kept. The imported one becomes the
// supplier's sheet in force (a pending one imported by a new parser keeps its row, RF-LP-04) and the previous
// one is deleted; its file goes once no sheet names it (returned, to delete after the transaction).
import type { Transaction } from "kysely";
import type { Database } from "@backend/db/schema";
import type { SheetWithFile, VatSource } from "@backend/db/tables/lists";
import { newId } from "@backend/app/newId";
import type { SheetControl } from "@shared/lists/types";

export interface ImportedSheet {
  // A pending sheet imported at start (RF-LP-04).
  pendingId: string | null;
  fileHash: string;
  fileKind: Database["supplier_sheet"]["file_kind"];
  fileName: string;
  uploadedAt: string;
}

export interface SheetFacts {
  supplierId: string;
  parserId: string;
  productCount: number;
  offerCount: number;
  vat: { isWithVat: boolean; source: VatSource };
  recipeId: string;
  control: SheetControl | null;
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

const keepNew = async (
  trx: Transaction<Database>,
  sheet: ImportedSheet,
  facts: SheetFacts,
): Promise<void> => {
  const values = {
    supplier_id: facts.supplierId,
    state: "current" as const,
    parser_id: facts.parserId,
    imported_at: facts.now.toISOString(),
    product_count: facts.productCount,
    offer_count: facts.offerCount,
    is_with_vat: facts.vat.isWithVat ? (1 as const) : (0 as const),
    vat_source: facts.vat.source,
    recipe_id: facts.recipeId,
    control: facts.control && JSON.stringify(facts.control),
    wait: null,
  };
  if (sheet.pendingId) {
    await trx.updateTable("supplier_sheet").set(values).where("id", "=", sheet.pendingId).execute();
    return;
  }
  await trx
    .insertInto("supplier_sheet")
    .values({
      ...values,
      id: newId(facts.now),
      file_hash: sheet.fileHash,
      file_kind: sheet.fileKind,
      file_name: sheet.fileName,
      uploaded_at: sheet.uploadedAt,
      parser_requested_at: null,
      parser_request_state: null,
      parser_issue_number: null,
    })
    .execute();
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
  if (previous.length)
    await trx
      .deleteFrom("supplier_sheet")
      .where(
        "id",
        "in",
        previous.map(({ id }) => id),
      )
      .execute();
  await keepNew(trx, sheet, facts);
  const used = await trx
    .selectFrom("supplier_sheet")
    .select("file_hash")
    .where("file_hash", "in", [sheet.fileHash, ...previous.flatMap(({ file_hash }) => file_hash ?? [])])
    .$narrowType<SheetWithFile>()
    .execute();
  return storedNames(previous, new Set(used.map(({ file_hash }) => file_hash)));
};
