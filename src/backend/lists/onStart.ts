// RF-LP-04, RF-LP-20, ADR-0025 §3 and §5, ADR-0067 §3 §7: at start (each deploy), the recipes that come with the application enter the
// database for the formats that have none. Once the server listens, in the background, the sheets on their way go on: one that
// nothing keeps from being imported is; one older than the list in force asks first; and the recipes left half written are written again. A
// sheet whose reader was asked for, once its issue is closed (it was delivered) and still on its way, says «El lector nuevo no la
// reconoce» and the issue gets a comment; without GitHub it is tried at the next start (S3 SRV-4). Sheet files no sheet names are
// deleted. One that can no longer be read within the limits is dropped (dropUnreadable, RNF-30).
import { readdir } from "node:fs/promises";
import type { AfterListen, StartContext } from "@backend/app/featureModules";
import { deleteFile } from "@backend/app/deleteFile";
import { recordFailure } from "@backend/app/recordFailure";
import type { SheetWithFile } from "@backend/db/tables/lists";
import { ApiError } from "@modules/request-guard/server/apiError";
import { askGithubLater, type AwaitingParser } from "./askGithubLater";
import { dropUnreadable } from "./dropUnreadable";
import { importTimer } from "./path/importTimer";
import { movePath } from "./path/movePath";
import { findPath, type StoredPath } from "./path/pathStore";
import { newWork, type PathRun, type SheetRow, type ShownStep } from "./path/pathTypes";
import { sheetLock } from "@backend/app/sheetLock";
import { writerQueue } from "./path/writerQueue";
import { rememberShipped } from "./recipeStore";
import { shippedRecipes } from "./shippedRecipes";

const sheetFile = /^[0-9a-f]{64}\.(xlsx|xls|csv)$/;

const deleteUnnamed = async ({ db, filesDir }: StartContext): Promise<void> => {
  const named = await db
    .selectFrom("supplier_sheet")
    .select(["file_hash", "file_kind"])
    .where("file_hash", "is not", null)
    .execute();
  const kept = new Set(named.map(({ file_hash, file_kind }) => `${file_hash}.${file_kind}`));
  const files = (await readdir(filesDir)).filter((name) => sheetFile.test(name) && !kept.has(name));
  for (const name of files) await deleteFile(filesDir, name);
};

const isAwaitingParser = (sheet: SheetRow): sheet is SheetRow & { parser_issue_number: number } =>
  sheet.parser_request_state === "waiting" && sheet.parser_issue_number !== null;

// One whose recipe is being written goes on where it was (writerQueue), one answered waits what is left (importTimer), and one that failed would only fail again.
const atRest = new Set<ShownStep["kind"]>(["queued", "processing", "failed", "importing"]);

// One of before this path has done nothing yet.
const startOf = (path: StoredPath | null): Pick<PathRun, "work" | "userId"> =>
  path ? { work: path.work, userId: path.userId } : { work: newWork(), userId: null };

// One the second program could not open is tried again: it may have it by now (ADR-0067 §5).
const isAtRest = ({ shown, work }: StoredPath): boolean => atRest.has(shown.kind) && !work.isUnopened;

const goOn = async (start: StartContext, sheet: SheetRow): Promise<AwaitingParser[]> => {
  const path = await findPath(start.db, sheet.id);
  const awaiting = isAwaitingParser(sheet) ? [{ id: sheet.id, issue: sheet.parser_issue_number }] : [];
  if (path && isAtRest(path)) return awaiting;
  const { kind } = await movePath({ ...start, ...startOf(path), sheet });
  return kind === "imported" ? [] : awaiting;
};

const goOnOrDrop = (start: StartContext, sheet: SheetRow): Promise<AwaitingParser[]> =>
  sheetLock(sheet.id, () => goOn(start, sheet)).catch(async (error: unknown) => {
    if (error instanceof ApiError) await sheetLock(sheet.id, () => dropUnreadable(start, sheet.id));
    else await recordFailure(start, { where: "planilla en espera", error });
    return [];
  });

const goOnAll = async (start: StartContext): Promise<void> => {
  const waiting = await start.db
    .selectFrom("supplier_sheet")
    .selectAll()
    .where("state", "!=", "current")
    .orderBy("uploaded_at")
    .$narrowType<SheetWithFile>()
    .execute();
  const awaiting: AwaitingParser[] = [];
  for (const sheet of waiting) awaiting.push(...(await goOnOrDrop(start, sheet)));
  // The files of the ones dropped.
  await deleteUnnamed(start);
  writerQueue.wake(start);
  importTimer.wake(start);
  await askGithubLater(start, awaiting)();
};

export const onStart = async (start: StartContext): Promise<AfterListen> => {
  await rememberShipped(start.db, shippedRecipes, start.clock());
  await deleteUnnamed(start);
  return () => goOnAll(start);
};
