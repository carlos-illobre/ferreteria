// CU-04 alternative flows, RF-LP-02: a sheet no parser recognises is kept pending, to import it when its parser
// is deployed (RF-LP-04); one two parsers recognise is rejected. Either opens its anomaly, keyed by the sheet.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { newId } from "@backend/app/newId";
import { openAnomaly } from "@backend/app/openAnomaly";
import type { TypedAnomaly } from "@shared/anomalies/anomalyData";
import type { SheetBook } from "@backend/app/readBook";
import type { ImportedSheet } from "./replaceSheet";
import { sheetSizes } from "./sheetSizes";

export interface Unread {
  db: Kysely<Database>;
  sheet: ImportedSheet;
  book: SheetBook;
  // Empty: no parser recognises it; two or more: rejected.
  parserIds: string[];
  userId: string;
  now: Date;
}

export const keepUnread = async ({ db, sheet, book, parserIds, userId, now }: Unread): Promise<void> => {
  const id = newId(now);
  const isPending = parserIds.length === 0;
  await db.transaction().execute(async (trx) => {
    await trx
      .insertInto("supplier_sheet")
      .values({
        id,
        supplier_id: null,
        file_hash: sheet.fileHash,
        file_kind: sheet.fileKind,
        file_name: sheet.fileName,
        state: isPending ? "pending" : "rejected",
        parser_id: null,
        uploaded_at: sheet.uploadedAt,
        imported_at: null,
        product_count: 0,
        offer_count: 0,
        is_with_vat: null,
        vat_source: null,
        parser_requested_at: null,
        parser_request_state: null,
        parser_issue_number: null,
      })
      .execute();
    const sheets = sheetSizes(book);
    const typed: TypedAnomaly = isPending
      ? { type: "sheetWithoutParser", data: { sheetId: id, sheets } }
      : { type: "sheetTwoParsers", data: { sheetId: id, sheets, parserIds } };
    await openAnomaly(trx, { ...typed, key: id, subject: sheet.fileName, originId: id, userId, now });
  });
};
