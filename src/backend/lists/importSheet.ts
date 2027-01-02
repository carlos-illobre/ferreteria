// CU-04 RF-LP-01 RF-LP-02 RF-LP-03 RF-LP-06 RF-LP-10 RF-LP-20 RF-LP-21: a sheet already uploaded goes on its way (path/) and answers what
// Planillas shows next: imported, when nothing is left to ask; or received, with the step it is in. The sheet already in force is not read again. The
// entry of the action says which it was (RF-AU-05, ADR-0050 §1).
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Context } from "hono";
import type { Transaction } from "kysely";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { newId } from "@backend/app/newId";
import { shownName } from "@backend/app/shownName";
import { sheetOfAccount } from "@backend/app/sheetOfAccount";
import type { Database } from "@backend/db/schema";
import type { SheetWithFile } from "@backend/db/tables/lists";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { businessDay } from "@backend/app/businessDay";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { ImportAnswer, ImportSheet, ImportSummary, SupplierList } from "@shared/lists/types";
import { auditImport } from "./auditImport";
import { listsData } from "./listsData";
import { movePath } from "./path/movePath";
import { findPath, readPath } from "./path/pathStore";
import { newWork, type SheetRow, type ShownStep } from "./path/pathTypes";
import { sheetLock } from "@backend/app/sheetLock";
import { shownPath } from "./path/shownPath";

type FileId = Pick<SheetRow, "file_hash" | "file_kind">;

// The row it already had while it waits, with the name it has now; or a new one. Sent twice at once, one row (RF-LP-20).
const keepRow = async (
  trx: Transaction<Database>,
  file: FileId,
  { fileName, now }: { fileName: string; now: Date },
): Promise<SheetRow> => {
  const waiting = await trx
    .updateTable("supplier_sheet")
    .set({ file_name: fileName })
    .where("file_hash", "=", file.file_hash)
    .where("state", "!=", "current")
    .returningAll()
    .$narrowType<SheetWithFile>()
    .executeTakeFirst();
  if (waiting) return waiting;
  return trx
    .insertInto("supplier_sheet")
    .values({
      ...{ ...file, id: newId(now), file_name: fileName, state: "pending", uploaded_at: now.toISOString() },
      ...{ supplier_id: null, parser_id: null, imported_at: null, product_count: 0, offer_count: 0 },
      ...{ is_with_vat: null, vat_source: null, parser_requested_at: null, parser_request_state: null },
      parser_issue_number: null,
    })
    .returningAll()
    .$narrowType<SheetWithFile>()
    .executeTakeFirstOrThrow();
};

// Who uploaded the one in force, and when.
const inForceOf = async (c: Context<AppEnv>, list: SupplierList) => {
  const sheet = await c.var.db
    .selectFrom("supplier_sheet")
    .leftJoin("sheet_path", "sheet_path.sheet_id", "supplier_sheet.id")
    .leftJoin("authorized_user", "authorized_user.id", "sheet_path.user_id")
    .select(["imported_at", "authorized_user.name", "sheet_path.user_id"])
    .where("supplier_sheet.id", "=", list.sheetId as string)
    .executeTakeFirstOrThrow();
  const on = dayMonth(businessDay(new Date(String(sheet.imported_at))));
  return { by: sheet.user_id === null ? null : shownName(sheet.name), on };
};

const sameSheet = async (c: Context<AppEnv>, sheetId: string): Promise<ImportAnswer> => {
  const data = await listsData(c.var.db, c.var.clock());
  const list = data.lists.find((one) => one.sheetId === sheetId) as SupplierList;
  return { kind: "same", data, list, inForce: await inForceOf(c, list) };
};

const imported = async (c: Context<AppEnv>, sheetId: string): Promise<ImportAnswer> => {
  await auditImport(c, sheetId);
  const data = await listsData(c.var.db, c.var.clock());
  const { changedCount } = data.lastImport as ImportSummary;
  const list = data.lists.find((one) => one.sheetId === sheetId) as SupplierList;
  return { kind: "imported", data, list, changedCount };
};

const answerOf = async (c: Context<AppEnv>, sheetId: string, { kind }: ShownStep): Promise<ImportAnswer> => {
  if (kind === "imported") return imported(c, sheetId);
  if (kind === "question") auditSummary({ type: "lists.leftWaiting" });
  else auditSummary({ type: "lists.leftPending" });
  const { db, clock, session } = c.var;
  const viewer = { db, now: clock(), userId: session.userId };
  return {
    kind: "received",
    data: await listsData(db, clock()),
    path: await shownPath(await readPath(db, sheetId), viewer),
  };
};

// One whose recipe is being written goes on being written.
const moveOn = async (c: Context<AppEnv>, sheet: SheetRow): Promise<ShownStep> => {
  const { db, clock, filesDir, session } = c.var;
  const known = await findPath(db, sheet.id);
  if (known?.shown.kind === "processing") return known.shown;
  const work = known?.work ?? newWork();
  return movePath({ db, clock, filesDir, sheet, work, userId: session.userId });
};

// RNF-30: one that can not even be read leaves nothing behind.
const forgetNew = async (c: Context<AppEnv>, sheetId: string): Promise<void> => {
  const { db } = c.var;
  if (!(await findPath(db, sheetId)))
    await db.deleteFrom("supplier_sheet").where("id", "=", sheetId).execute();
};

const fileOf = ({ file }: ImportSheet): FileId => {
  const [file_hash, file_kind] = file.split(".") as [string, FileId["file_kind"]];
  return { file_hash, file_kind };
};

export const importSheet = async (c: Context<AppEnv>, request: ImportSheet): Promise<ImportAnswer> => {
  const { db, filesDir, session, clock } = c.var;
  const file = fileOf(request);
  const inForce = await db
    .selectFrom("supplier_sheet")
    .select("id")
    .where("file_hash", "=", file.file_hash)
    .where("state", "=", "current")
    .executeTakeFirst();
  if (inForce) return sameSheet(c, inForce.id);
  if (!existsSync(join(filesDir, request.file)))
    throw new ApiError(404, "sheet_not_found", "The sheet was not uploaded.");
  const named = { fileName: request.fileName, now: clock() };
  const sheet = await db.transaction().execute((trx) => keepRow(trx, file, named));
  return sheetLock(sheet.id, async () => {
    const shown = await sheetOfAccount(session.userId, () => moveOn(c, sheet)).catch(
      async (error: unknown) => {
        await forgetNew(c, sheet.id);
        throw error;
      },
    );
    return answerOf(c, sheet.id, shown);
  });
};
