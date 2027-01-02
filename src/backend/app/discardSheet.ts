// RF-AN-02, RF-LP-02: «Descartar la planilla»: the sheet no parser reads leaves Planillas. Returns its stored file
// to delete once the transaction commits, unless another sheet names the same file (ADR-0026 §6).
import type { Transaction } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { Database } from "@backend/db/schema";
import type { SheetWithFile } from "@backend/db/tables/lists";

export const discardSheet = async (trx: Transaction<Database>, sheetId: string): Promise<string | null> => {
  // A change of state: only a sheet not in force; 0 rows = it was imported or discarded meanwhile.
  const sheet = await trx
    .deleteFrom("supplier_sheet")
    .where("id", "=", sheetId)
    .where("state", "!=", "current")
    .returning(["file_hash", "file_kind"])
    .$narrowType<SheetWithFile>()
    .executeTakeFirst();
  if (!sheet) throw new ApiError(409, "sheet_not_pending", "The sheet was imported or discarded.");
  await trx.deleteFrom("sheet_path").where("sheet_id", "=", sheetId).execute();
  const other = await trx
    .selectFrom("supplier_sheet")
    .select("id")
    .where("file_hash", "=", sheet.file_hash)
    .executeTakeFirst();
  return other ? null : `${sheet.file_hash}.${sheet.file_kind}`;
};
