// CU-27 RF-VP-03 RF-VP-04 RF-VP-06 RF-VP-29, ADR-0059 §3 and §4: a supplier's last sheet, or one no parser knows, opened
// to be seen. It is asked for by its id, never by a file's name. Each request counts for its account (RNF-30).
import type { Context } from "hono";
import type { Kysely, Selectable } from "kysely";
import type { AppEnv } from "@backend/app/appEnv";
import { importedWhen } from "@backend/app/importedWhen";
import { sheetOfAccount } from "@backend/app/sheetOfAccount";
import type { Database } from "@backend/db/schema";
import { canAny } from "@modules/access/shared/can";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { SheetViewData } from "@shared/lists/sheetTypes";
import { knownSheet } from "./knownSheet";
import { codesOfSupplier, hasSheetFile, sheetTabs } from "./sheetTabs";

type Sheet = Selectable<Database["supplier_sheet"]> & { supplier: string | null };

const notFound = (): ApiError => new ApiError(404, "sheet_not_found", "The sheet is not kept any more.");

const sheetOf = async (db: Kysely<Database>, id: string): Promise<Sheet> => {
  const sheet = await db
    .selectFrom("supplier_sheet")
    .leftJoin("supplier", "supplier.id", "supplier_sheet.supplier_id")
    .selectAll("supplier_sheet")
    .select("supplier.name as supplier")
    .where("supplier_sheet.id", "=", id)
    .executeTakeFirst();
  if (!sheet) throw notFound();
  return sheet;
};

export const sheetViewData = async (c: Context<AppEnv>, id: string): Promise<SheetViewData> => {
  const { db, filesDir, clock, session, permissions } = c.var;
  const sheet = await sheetOf(db, id);
  if (!hasSheetFile(filesDir, sheet)) throw notFound();
  const tabs = await sheetOfAccount(session.userId, () => sheetTabs(filesDir, sheet));
  const ids = await codesOfSupplier(db, sheet.supplier_id);
  return {
    supplier: sheet.supplier,
    file: sheet.file_name,
    when: importedWhen(sheet.imported_at ?? sheet.uploaded_at, clock()),
    tabs: tabs.map((tab) => knownSheet(tab, ids)),
    ...(canAny(permissions, ["lists.import"])
      ? { fileUrl: `/api/files/${sheet.file_hash}.${sheet.file_kind}` }
      : {}),
  };
};
