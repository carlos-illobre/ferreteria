// CU-04 RF-LP-02 RF-LP-21 ADR-0067 §7: what the routes of a sheet on its way do: seeing it, answering, deciding and writing its recipe again.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { newId } from "@backend/app/newId";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AnswerSheet, DecideSheet, SheetPath, SheetToRedo } from "@shared/lists/sheetPathTypes";
import { auditImport } from "../auditImport";
import { keepAnswer } from "./answerPath";
import { keepLast } from "./importWait";
import { movePath } from "./movePath";
import { readPath, savePath, type StoredPath } from "./pathStore";
import { newWork, type PathRun, type ShownStep } from "./pathTypes";
import { sheetLock } from "@backend/app/sheetLock";
import { shownPath } from "./shownPath";

const runOf = (c: Context<AppEnv>, { sheet, work }: StoredPath): PathRun => {
  const { db, clock, filesDir, session } = c.var;
  return { db, clock, filesDir, sheet, work, userId: session.userId };
};

const shownNow = async (c: Context<AppEnv>, sheetId: string, product = 0): Promise<SheetPath> => {
  const { db, clock, session } = c.var;
  return shownPath(await readPath(db, sheetId), { db, now: clock(), userId: session.userId, product });
};

export const pathOfSheet = async (c: Context<AppEnv>, sheetId: string): Promise<SheetPath> => {
  const asked = Number(c.req.query("product"));
  const product = Number.isInteger(asked) && asked > 0 ? asked : 0;
  return shownNow(c, sheetId, product);
};

// The last answer imports it, at once when there is no wait: then the entry says so.
const moveOn = async (c: Context<AppEnv>, run: PathRun): Promise<void> => {
  const { kind } = await movePath(run);
  if (kind === "imported") await auditImport(c, run.sheet.id);
};

export const answerSheet = (c: Context<AppEnv>, sent: AnswerSheet): Promise<SheetPath> =>
  sheetLock(sent.sheetId, async () => {
    const path = await readPath(c.var.db, sent.sheetId);
    const run = runOf(c, path);
    const before = structuredClone(run.work);
    const { asked, answered } = await keepAnswer(run, path, sent);
    if (sent.answer.kind !== "unknown") keepLast(run, { before, shown: path.shown, text: answered });
    if (sent.answer.kind === "unknown") auditSummary({ type: "lists.notKnown" });
    auditSummary({ targets: [{ kind: "listQuestion", id: sent.sheetId, name: `${asked} ${answered}` }] });
    if (sent.answer.kind === "unknown") await savePath(run, path.shown);
    else await moveOn(c, run);
    return shownNow(c, sent.sheetId);
  });

const can = (shown: ShownStep, decision: DecideSheet["decision"]): boolean => {
  if (decision === "import") return shown.kind === "older";
  if (decision === "reader") return shown.kind === "noKey" && shown.canUseReader;
  return shown.kind === "failed" || shown.kind === "noKey";
};

export const decideSheet = (c: Context<AppEnv>, { sheetId, decision }: DecideSheet): Promise<SheetPath> =>
  sheetLock(sheetId, async () => {
    const path = await readPath(c.var.db, sheetId);
    if (!can(path.shown, decision))
      throw new ApiError(409, "sheet_moved_on", "The sheet is in another step now.");
    const run = runOf(c, path);
    const before = structuredClone(run.work);
    keepLast(run, { before, shown: path.shown, text: decisionNames[decision] });
    if (decision === "import") run.work.olderSureOf = run.work.against;
    if (decision === "reader") run.work.isByReader = true;
    if (decision === "redo") Object.assign(run.work, { calls: 0, rulings: [] });
    auditSummary({ targets: [{ kind: "listQuestion", id: sheetId, name: decisionNames[decision] }] });
    await moveOn(c, run);
    return shownNow(c, sheetId);
  });

const decisionNames: Record<DecideSheet["decision"], string> = {
  import: "Importar la lista más vieja",
  reader: "Importar con el lector de antes",
  redo: "Probar otra vez",
};

// Over the sheet in force, which stays as it is until the new recipe reads it without a doubt.
export const redoRecipe = async (c: Context<AppEnv>, { sheetId }: SheetToRedo): Promise<SheetPath> => {
  const { db, clock } = c.var;
  const sheet = await db
    .selectFrom("supplier_sheet")
    .innerJoin("supplier", "supplier.id", "supplier_sheet.supplier_id")
    .select(["file_hash", "file_kind", "file_name", "parser_id", "uploaded_at", "supplier.name as supplier"])
    .where("supplier_sheet.id", "=", sheetId)
    .where("state", "=", "current")
    .where("file_hash", "is not", null)
    .where("parser_id", "is not", null)
    .executeTakeFirst();
  if (!sheet) throw new ApiError(404, "sheet_not_found", "The sheet is not in force any more.");
  const [id, { supplier, parser_id, ...file }] = [newId(clock()), sheet];
  await db
    .insertInto("supplier_sheet")
    .values({
      // It is as old as the one it is a copy of.
      ...{ ...file, id, state: "pending", supplier_id: null },
      ...{ parser_id: null, imported_at: null, product_count: 0, offer_count: 0, is_with_vat: null },
      ...{ vat_source: null, parser_requested_at: null, parser_request_state: null },
      parser_issue_number: null,
    })
    .execute();
  const row = { ...sheet, id } as unknown as PathRun["sheet"];
  const work = { ...newWork(), redoOf: parser_id, supplier };
  const run = runOf(c, { sheet: { ...row, state: "pending" }, work } as StoredPath);
  await movePath(run);
  return shownNow(c, id);
};
