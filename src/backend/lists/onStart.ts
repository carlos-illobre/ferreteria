// RF-LP-04, ADR-0025 §3 and §5: at start (each deploy), the pending sheets are tried again with the parsers now
// deployed: one that a single parser recognises is imported by itself and its anomaly closes; one that two
// recognise is rejected. A parser that does not know the VAT takes the previous answer of its format, or «sin
// IVA», and the sheet says it was assumed. Sheet files no sheet names (a VAT question never answered) are deleted.
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Kysely, Selectable } from "kysely";
import type { StartContext } from "@backend/app/featureModules";
import { deleteFile } from "@backend/app/deleteFile";
import { openAnomaly } from "@backend/app/openAnomaly";
import type { Database } from "@backend/db/schema";
import { importList } from "./importList";
import type { ParserContract, SheetBook } from "./parserContract";
import { readBook } from "./readBook";
import { recognizeSheet } from "./recognizeSheet";

type Pending = Selectable<Database["supplier_sheet"]>;

const previousVat = async (db: Kysely<Database>, parserId: string): Promise<boolean> =>
  (
    await db
      .selectFrom("parser_vat")
      .select("is_with_vat")
      .where("parser_id", "=", parserId)
      .executeTakeFirst()
  )?.is_with_vat === 1;

const importPending = async (
  start: StartContext,
  { pending, book, parser }: { pending: Pending; book: SheetBook; parser: ParserContract },
): Promise<void> => {
  const list = parser.parse(book, pending.file_name);
  const vat =
    list.isWithVat === null
      ? { isWithVat: await previousVat(start.db, parser.id), source: "assumed" as const }
      : { isWithVat: list.isWithVat, source: "sheet" as const };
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

const reject = async ({ db, clock }: StartContext, pending: Pending, parserIds: string[]): Promise<void> => {
  await db.updateTable("supplier_sheet").set({ state: "rejected" }).where("id", "=", pending.id).execute();
  await openAnomaly(db, {
    type: "sheetTwoParsers",
    key: pending.id,
    subject: pending.file_name,
    data: { sheetId: pending.id, parserIds },
    originId: pending.id,
    userId: null,
    now: clock(),
  });
};

const retry = async (start: StartContext, pending: Pending): Promise<void> => {
  const book = readBook(
    await readFile(join(start.filesDir, `${pending.file_hash}.${pending.file_kind}`)),
    pending.file_kind,
  );
  const recognized = recognizeSheet(book, pending.file_name);
  if (recognized.kind === "one") await importPending(start, { pending, book, parser: recognized.parser });
  if (recognized.kind === "two") await reject(start, pending, recognized.parserIds);
};

const sheetFile = /^[0-9a-f]{64}\.(xlsx|xls|csv)$/;

const deleteUnnamed = async ({ db, filesDir }: StartContext): Promise<void> => {
  const named = await db.selectFrom("supplier_sheet").select(["file_hash", "file_kind"]).execute();
  const kept = new Set(named.map(({ file_hash, file_kind }) => `${file_hash}.${file_kind}`));
  const files = (await readdir(filesDir)).filter((name) => sheetFile.test(name) && !kept.has(name));
  for (const name of files) await deleteFile(filesDir, name);
};

export const onStart = async (start: StartContext): Promise<void> => {
  const pending = await start.db
    .selectFrom("supplier_sheet")
    .selectAll()
    .where("state", "=", "pending")
    .execute();
  for (const sheet of pending) await retry(start, sheet);
  await deleteUnnamed(start);
};
