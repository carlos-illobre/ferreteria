// CU-27 RF-VP-03 RF-VP-04 RF-VP-06 RF-VP-29, ADR-0059 §3 and §4: a supplier's last sheet, or one no parser knows, opened
// to be seen. It is asked for by its id, never by a file's name. It is read each time; two requests of the same sheet at
// once share the reading, and each one counts for its account (RNF-30).
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Context } from "hono";
import type { Kysely, Selectable } from "kysely";
import type { AppEnv } from "@backend/app/appEnv";
import { importedWhen } from "@backend/app/importedWhen";
import { sheetOfAccount } from "@backend/app/sheetOfAccount";
import { sheetView, type SheetViewTab } from "@backend/app/sheetView";
import type { Database } from "@backend/db/schema";
import { canAny } from "@modules/access/shared/can";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { SheetViewData } from "@shared/lists/sheetTypes";
import { knownSheet } from "./knownSheet";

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

const readings = new Map<string, Promise<SheetViewTab[]>>();

const readingOf = (path: string, kind: Sheet["file_kind"]): Promise<SheetViewTab[]> => {
  const going = readings.get(path);
  if (going) return going;
  const reading = readFile(path)
    .then((bytes) => sheetView(bytes, kind))
    .finally(() => readings.delete(path));
  readings.set(path, reading);
  return reading;
};

// RF-CF-07: a sheet whose file was missing at start has none.
const tabsOf = async (filesDir: string, { file_hash, file_kind }: Sheet): Promise<SheetViewTab[]> => {
  const path = join(filesDir, `${file_hash}.${file_kind}`);
  if (file_hash === null || !existsSync(path)) throw notFound();
  return readingOf(path, file_kind);
};

const idsOf = async (db: Kysely<Database>, supplierId: string | null): Promise<Map<string, string>> => {
  if (supplierId === null) return new Map();
  const products = await db
    .selectFrom("product")
    .select(["id", "code"])
    .where("supplier_id", "=", supplierId)
    .where("code", "is not", null)
    .$narrowType<{ code: string }>()
    .execute();
  return new Map(products.map(({ id, code }) => [code, id]));
};

export const sheetViewData = async (c: Context<AppEnv>, id: string): Promise<SheetViewData> => {
  const { db, filesDir, clock, session, permissions } = c.var;
  const sheet = await sheetOf(db, id);
  const tabs = await sheetOfAccount(session.userId, () => tabsOf(filesDir, sheet));
  const ids = await idsOf(db, sheet.supplier_id);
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
