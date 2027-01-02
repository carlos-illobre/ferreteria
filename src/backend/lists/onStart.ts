// RF-LP-04, ADR-0025 §3 and §5, ADR-0067 §3: at start (each deploy), the recipes that come with the application enter the
// database for the formats that have none, and the pending sheets are tried again: one that a recipe reads without doubts is
// imported by itself and its anomaly closes; one with doubts waits for a person; one that two recipes fit is rejected. A recipe that
// does not know the VAT takes the previous answer of its format (RF-LP-06); with none, the sheet waits, marked with its
// format, until someone answers the question in Planillas: a wrong guess would move every price by the VAT. A sheet whose
// reader was asked for, once its issue is closed (it was delivered) and still no recipe reads it, says «El lector nuevo no la
// reconoce» and the issue gets a comment (RF-LP-04, ADR-0025 §3); without GitHub it is tried at the next start. GitHub is asked
// once the server listens, in the background (S3 SRV-4): with it not answering, the start never waits. Sheet files no sheet
// names (a question never answered) are deleted. One that can no longer be read within the limits is dropped
// (dropUnreadable, RNF-30).
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Kysely, Selectable } from "kysely";
import type { AfterListen, StartContext } from "@backend/app/featureModules";
import { askGithubLater, type AwaitingParser } from "./askGithubLater";
import { deleteFile } from "@backend/app/deleteFile";
import type { Database } from "@backend/db/schema";
import type { SheetWithFile } from "@backend/db/tables/lists";
import { dropUnreadable } from "./dropUnreadable";
import { keepUnread, keepVatAsked, keepWaiting, type Keeping } from "./keepUnread";
import { readList } from "./readList";
import { currentRecipes, rememberShipped } from "./recipeStore";
import type { SheetFacts } from "./replaceSheet";
import { shippedRecipes } from "./shippedRecipes";
import { takeSheet, type SheetToTake, type TakenSheet } from "./takeSheet";

type Pending = Selectable<Database["supplier_sheet"]> & SheetWithFile;

const previousVat = async (db: Kysely<Database>, formatId: string): Promise<SheetFacts["vat"] | null> => {
  const previous = await db
    .selectFrom("parser_vat")
    .select("is_with_vat")
    .where("parser_id", "=", formatId)
    .executeTakeFirst();
  return previous ? { isWithVat: previous.is_with_vat === 1, source: "previous" } : null;
};

const jobOf = (
  { db, filesDir, clock }: StartContext,
  pending: Pending,
  read: Pick<SheetToTake, "book" | "recipes">,
): SheetToTake => ({
  ...{ db, filesDir, userId: null, now: clock(), sure: pending.sure, ...read },
  sheet: {
    pendingId: pending.id,
    fileHash: pending.file_hash,
    fileKind: pending.file_kind,
    fileName: pending.file_name,
    uploadedAt: pending.uploaded_at,
  },
  vatOf: (formatId) => previousVat(db, formatId),
});

// What was not imported goes on waiting, as it is now.
const keep = async (job: SheetToTake, taken: TakenSheet): Promise<void> => {
  const keeping: Keeping = { db: job.db, sheet: job.sheet, userId: null, now: job.now };
  if (taken.kind === "waits") await keepWaiting(keeping, taken.wait);
  if (taken.kind === "vat") await keepVatAsked(keeping, taken.formatId, job.sure);
  if (taken.kind === "unread") await keepUnread(keeping, { book: job.book, formatIds: taken.formatIds });
};

const isAwaitingParser = (pending: Pending): pending is Pending & { parser_issue_number: number } =>
  pending.parser_request_state === "waiting" && pending.parser_issue_number !== null;

// The sheet that still waits on its reader's issue, for after listening.
const retry = async (start: StartContext, pending: Pending): Promise<AwaitingParser[]> => {
  const recipes = await currentRecipes(start.db);
  const file = await readFile(join(start.filesDir, `${pending.file_hash}.${pending.file_kind}`));
  const book = await readList(file, pending.file_kind, recipes).catch(() => null);
  if (!book) {
    await dropUnreadable(start, pending.id);
    return [];
  }
  const job = jobOf(start, pending, { book, recipes });
  const taken = await takeSheet(job);
  await keep(job, taken);
  const isUnread = taken.kind === "unread" && !taken.formatIds.length;
  return isUnread && isAwaitingParser(pending)
    ? [{ id: pending.id, issue: pending.parser_issue_number }]
    : [];
};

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

export const onStart = async (start: StartContext): Promise<AfterListen> => {
  await rememberShipped(start.db, shippedRecipes, start.clock());
  const pending = await start.db
    .selectFrom("supplier_sheet")
    .selectAll()
    .where("state", "=", "pending")
    .$narrowType<SheetWithFile>()
    .execute();
  const awaiting: AwaitingParser[] = [];
  for (const sheet of pending) awaiting.push(...(await retry(start, sheet)));
  await deleteUnnamed(start);
  return askGithubLater(start, awaiting);
};
