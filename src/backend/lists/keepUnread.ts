// CU-04 alternative flows, RF-LP-02, ADR-0067 §4 §5: a sheet that is not imported yet keeps its row in Planillas: pending, with its
// anomaly, while no recipe reads it (RF-LP-04); rejected, with its own, when two fit; pending without any when it was read
// but someone has to be sure, or say whether its prices include VAT. Each returns the row's id.
import type { Kysely, Transaction } from "kysely";
import type { Database } from "@backend/db/schema";
import { closeAnomaly } from "@backend/app/closeAnomaly";
import { newId } from "@backend/app/newId";
import { openAnomaly } from "@backend/app/openAnomaly";
import type { TypedAnomaly } from "@shared/anomalies/types";
import type { SheetBook } from "@backend/app/readBook";
import type { SheetWait } from "@shared/lists/types";
import type { ImportedSheet } from "./replaceSheet";
import { sheetSizes } from "./sheetSizes";

export interface Keeping {
  db: Kysely<Database>;
  sheet: ImportedSheet;
  // null: at start, by itself.
  userId: string | null;
  now: Date;
}

type Row = Database["supplier_sheet"];
type Kept = Partial<Pick<Row, "state" | "wait" | "sure" | "parser_id">>;

// The row it already had, or a new one.
const keepRow = async (trx: Transaction<Database>, { sheet, now }: Keeping, kept: Kept): Promise<string> => {
  if (sheet.pendingId) {
    // The same file sent again with another name takes the last one.
    await trx
      .updateTable("supplier_sheet")
      .set({ ...kept, file_name: sheet.fileName })
      .where("id", "=", sheet.pendingId)
      .execute();
    return sheet.pendingId;
  }
  const id = newId(now);
  await trx
    .insertInto("supplier_sheet")
    .values({
      ...{ id, supplier_id: null, file_hash: sheet.fileHash, file_kind: sheet.fileKind },
      ...{ file_name: sheet.fileName, state: "pending", parser_id: null, uploaded_at: sheet.uploadedAt },
      ...{ imported_at: null, product_count: 0, offer_count: 0, is_with_vat: null, vat_source: null },
      ...{ parser_requested_at: null, parser_request_state: null, parser_issue_number: null },
      ...kept,
    })
    .execute();
  return id;
};

// formatIds: empty, no recipe reads it; two or more fit.
export const keepUnread = (
  keeping: Keeping,
  { book, formatIds }: { book: SheetBook; formatIds: string[] },
): Promise<string> =>
  keeping.db.transaction().execute(async (trx) => {
    const isPending = formatIds.length === 0;
    const state = isPending ? "pending" : "rejected";
    const id = await keepRow(trx, keeping, { state, wait: null, sure: null, parser_id: null });
    const sheets = sheetSizes(book);
    const typed: TypedAnomaly = isPending
      ? { type: "sheetWithoutParser", data: { sheetId: id, sheets } }
      : { type: "sheetTwoParsers", data: { sheetId: id, sheets, parserIds: formatIds } };
    const { userId, now, sheet } = keeping;
    await openAnomaly(trx, { ...typed, key: id, subject: sheet.fileName, originId: id, userId, now });
    return id;
  });

// It is read already: «no sabemos leer» is no longer true.
export const keepWaiting = (keeping: Keeping, wait: SheetWait): Promise<string> =>
  keeping.db.transaction().execute(async (trx) => {
    const id = await keepRow(trx, keeping, { wait: JSON.stringify(wait), sure: null, parser_id: null });
    await closeAnomaly(trx, { type: "sheetWithoutParser", key: id, now: keeping.now });
    return id;
  });

// sure: the doubts already settled, so they are not asked again with the answer.
export const keepVatAsked = (keeping: Keeping, formatId: string, sure: string | null): Promise<string> =>
  keeping.db.transaction().execute((trx) => keepRow(trx, keeping, { wait: null, sure, parser_id: formatId }));
