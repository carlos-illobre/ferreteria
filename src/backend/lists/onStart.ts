// RF-LP-04, ADR-0025 §3 and §5: at start (each deploy), the pending sheets are tried again with the parsers now
// deployed: one that a single parser recognises is imported by itself and its anomaly closes; one that two
// recognise is rejected. A parser that does not know the VAT takes the previous answer of its format (RF-LP-06);
// with none, the sheet waits, marked with its parser, until someone answers the question in Planillas: a wrong
// guess would move every price by the VAT. A sheet whose parser was asked for, once its issue is closed (the parser
// was delivered) and still no parser reads it, says «El lector nuevo no la reconoce» and the issue gets a comment
// (RF-LP-04, ADR-0025 §3); without GitHub it is tried at the next start. Only
// production and tests do it: preproduction's request came with production's copy (RF-CF-26). Sheet files no sheet names (a question never
// answered) are deleted. One that can no longer be read within the limits is dropped (dropUnreadable, RNF-30).
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Kysely, Selectable } from "kysely";
import { backupEnvironmentOf } from "@shared/backup/backupEnvironment";
import type { StartContext } from "@backend/app/featureModules";
import { deleteFile } from "@backend/app/deleteFile";
import { githubIssues, issueTarget, type IssueTarget } from "@backend/app/githubIssues";
import { openAnomaly } from "@backend/app/openAnomaly";
import type { Database } from "@backend/db/schema";
import type { SheetWithFile } from "@backend/db/tables/lists";
import { importList } from "./importList";
import type { ParsedList } from "./parsedList";
import type { SheetBook } from "@backend/app/readBook";
import type { ParserContract } from "./parserContract";
import { readBook } from "@backend/app/readBook";
import { recognizeSheet } from "./recognizeSheet";
import { dropUnreadable } from "./dropUnreadable";
import type { SheetFacts } from "./replaceSheet";
import { sheetSizes } from "./sheetSizes";

type Pending = Selectable<Database["supplier_sheet"]> & SheetWithFile;

const previousVat = async (db: Kysely<Database>, parserId: string): Promise<boolean | null> => {
  const previous = await db
    .selectFrom("parser_vat")
    .select("is_with_vat")
    .where("parser_id", "=", parserId)
    .executeTakeFirst();
  return previous ? previous.is_with_vat === 1 : null;
};

const vatOf = async (
  db: Kysely<Database>,
  list: ParsedList,
  parserId: string,
): Promise<SheetFacts["vat"] | null> => {
  if (list.isWithVat !== null) return { isWithVat: list.isWithVat, source: "sheet" };
  const isWithVat = await previousVat(db, parserId);
  return isWithVat === null ? null : { isWithVat, source: "previous" };
};

const importPending = async (
  start: StartContext,
  { pending, book, parser }: { pending: Pending; book: SheetBook; parser: ParserContract },
): Promise<void> => {
  const list = parser.parse(book, pending.file_name);
  const vat = await vatOf(start.db, list, parser.id);
  if (!vat) {
    await start.db
      .updateTable("supplier_sheet")
      .set({ parser_id: parser.id })
      .where("id", "=", pending.id)
      .execute();
    return;
  }
  const sheet = {
    pendingId: pending.id,
    fileHash: pending.file_hash,
    fileKind: pending.file_kind,
    fileName: pending.file_name,
    uploadedAt: pending.uploaded_at,
  };
  const { db, filesDir } = start;
  await importList({ db, filesDir, userId: null, now: start.clock(), sheet, parserId: parser.id, list, vat });
};

const reject = async (
  { db, clock }: StartContext,
  { pending, book, parserIds }: { pending: Pending; book: SheetBook; parserIds: string[] },
): Promise<void> => {
  await db.updateTable("supplier_sheet").set({ state: "rejected" }).where("id", "=", pending.id).execute();
  await openAnomaly(db, {
    type: "sheetTwoParsers",
    key: pending.id,
    subject: pending.file_name,
    data: { sheetId: pending.id, sheets: sheetSizes(book), parserIds },
    originId: pending.id,
    userId: null,
    now: clock(),
  });
};

const NOT_RECOGNIZED = [
  "El lector nuevo no reconoce la planilla real (RF-LP-04): sigue pendiente y su anomalía, abierta.",
  "Hace falta corregir el lector con esta planilla; en la anomalía se puede pedir otra vez, con una muestra nueva.",
].join("\n\n");

// The issue's target, or null when the server has no token or no repository (ADR-0049 §3.6, §4).
const targetOrNull = (start: StartContext): Promise<IssueTarget | null> =>
  issueTarget({ ...start, env: process.env }, fetch).catch(() => null);

const tellNotRecognized = async (start: StartContext, { id, issue }: { id: string; issue: number }) => {
  const { db } = start;
  // RF-CF-26 (S7 SRV-5): nor an environment nobody knows.
  if (!backupEnvironmentOf(process.env["BACKUP_ENVIRONMENT"])) return;
  const target = await targetOrNull(start);
  if (!target || !(await githubIssues.isClosed(issue, target))) return;
  await githubIssues.comment(issue, NOT_RECOGNIZED, target);
  await db
    .updateTable("supplier_sheet")
    .set({ parser_request_state: "notRecognized" })
    .where("id", "=", id)
    .execute();
};

const isAwaitingParser = (pending: Pending): pending is Pending & { parser_issue_number: number } =>
  pending.parser_request_state === "waiting" && pending.parser_issue_number !== null;

const tryParsers = async (start: StartContext, pending: Pending, book: SheetBook): Promise<void> => {
  const recognized = recognizeSheet(book, pending.file_name);
  if (recognized.kind === "one") await importPending(start, { pending, book, parser: recognized.parser });
  if (recognized.kind === "two") await reject(start, { pending, book, parserIds: recognized.parserIds });
  if (recognized.kind === "none" && isAwaitingParser(pending))
    await tellNotRecognized(start, { id: pending.id, issue: pending.parser_issue_number }).catch(
      () => undefined,
    );
};

const retry = async (start: StartContext, pending: Pending): Promise<void> => {
  const file = await readFile(join(start.filesDir, `${pending.file_hash}.${pending.file_kind}`));
  const book = await readBook(file, pending.file_kind).catch(() => null);
  await (book ? tryParsers(start, pending, book) : dropUnreadable(start, pending.id));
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

export const onStart = async (start: StartContext): Promise<void> => {
  const pending = await start.db
    .selectFrom("supplier_sheet")
    .selectAll()
    .where("state", "=", "pending")
    .$narrowType<SheetWithFile>()
    .execute();
  for (const sheet of pending) await retry(start, sheet);
  await deleteUnnamed(start);
};
