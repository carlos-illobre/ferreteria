// CU-04 RF-LP-01 RF-LP-02 RF-LP-03 RF-LP-06 RF-LP-10: a sheet already uploaded is read and every parser tried. One
// recognises it: it is imported, unless its parser does not know whether the prices include VAT and the user was
// not asked yet (then the question goes back, marked with the previous answer). None or two: it is kept, pending or
// rejected, with its anomaly. Answers what Planillas shows next. The entry of the action says which of the three it
// was: imported with its counts and its supplier (one entry, not one per price), asked about VAT, or left pending
// (RF-AU-05, ADR-0050 §1).
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { ApiError } from "@modules/request-guard/server/apiError";
import { fullCatalogGzip } from "@backend/app/fullCatalogGzip";
import type { ImportAnswer, ImportSheet, ImportSummary, SupplierList } from "@shared/lists/types";
import { importList } from "./importList";
import { keepUnread } from "./keepUnread";
import { listsData } from "./listsData";
import type { SheetBook } from "@backend/app/readBook";
import type { ParserContract } from "./parserContract";
import { sheetOfAccount } from "@backend/app/sheetOfAccount";
import { recognizeSheet } from "./recognizeSheet";
import type { ImportedSheet } from "./replaceSheet";
import { vatQuestion } from "./vatQuestion";
import { parseList } from "./parseList";
import { readList } from "./readList";

interface Read {
  c: Context<AppEnv>;
  request: ImportSheet;
  sheet: ImportedSheet;
  book: SheetBook;
}

const readUpload = async (filesDir: string, file: string): Promise<Uint8Array> => {
  const path = join(filesDir, file);
  if (!existsSync(path)) throw new ApiError(404, "sheet_not_found", "The sheet was not uploaded.");
  return readFile(path);
};

const isUnread = ({ state }: SupplierList): boolean => state === "pending" || state === "rejected";

// Kept pending (no parser) or rejected (two); the newest file waiting is this one.
const keep = async ({ c, sheet, book }: Read, parserIds: string[]): Promise<ImportAnswer> => {
  const { db, session, clock } = c.var;
  await keepUnread({ db, sheet, book, parserIds, userId: session.userId, now: clock() });
  auditSummary({ type: "lists.leftPending" });
  const data = await listsData(db, c.var.filesDir, clock());
  return { kind: "unread", data, list: data.lists.find(isUnread) as SupplierList };
};

const read = async ({ c, request, sheet, book }: Read, parser: ParserContract): Promise<ImportAnswer> => {
  const { db, filesDir, clock, session } = c.var;
  const list = parseList(parser, book, request.fileName);
  const isWithVat = list.isWithVat ?? request.isWithVat;
  const parserId = parser.id;
  if (isWithVat === null) {
    auditSummary({ type: "lists.vatAsked", isStep: true });
    return {
      kind: "vat",
      question: await vatQuestion(db, { parserId, list, fileName: request.fileName, upload: request.file }),
    };
  }
  const vat = { isWithVat, source: list.isWithVat === null ? ("answered" as const) : ("sheet" as const) };
  const supplierId = await importList({
    db,
    filesDir,
    userId: session.userId,
    now: clock(),
    sheet,
    parserId,
    list,
    vat,
  });
  // RNF-20, ADR-0029 §7: what a device would download now.
  c.var.recordMetric("catalog.bytes", (await fullCatalogGzip(db, clock())).byteLength);
  const data = await listsData(db, filesDir, clock());
  const { changedCount, newCount } = data.lastImport as ImportSummary;
  auditSummary({
    counts: { prices: changedCount, newProducts: newCount },
    targets: [{ kind: "supplier", id: supplierId, name: null }],
  });
  return {
    kind: "imported",
    data,
    list: data.lists.find(({ supplier }) => supplier === list.supplier) as SupplierList,
    changedCount,
  };
};

// RF-LP-04: a waiting sheet answered in Planillas keeps its row.
const sheetOf = async (
  c: Context<AppEnv>,
  fileName: string,
  [fileHash, fileKind]: [string, ImportedSheet["fileKind"]],
): Promise<ImportedSheet> => {
  const pending = await c.var.db
    .selectFrom("supplier_sheet")
    .select(["id", "uploaded_at"])
    .where("file_hash", "=", fileHash)
    .where("state", "=", "pending")
    .executeTakeFirst();
  return {
    pendingId: pending?.id ?? null,
    fileHash,
    fileKind,
    fileName,
    uploadedAt: pending?.uploaded_at ?? c.var.clock().toISOString(),
  };
};

export const importSheet = async (c: Context<AppEnv>, request: ImportSheet): Promise<ImportAnswer> => {
  const [fileHash, fileKind] = request.file.split(".") as [string, ImportedSheet["fileKind"]];
  const bytes = await readUpload(c.var.filesDir, request.file);
  const book = await sheetOfAccount(c.var.session.userId, () => readList(bytes, fileKind));
  const sheet = await sheetOf(c, request.fileName, [fileHash, fileKind]);
  const recognized = recognizeSheet(book, request.fileName);
  if (recognized.kind === "one") return read({ c, request, sheet, book }, recognized.parser);
  return keep({ c, request, sheet, book }, recognized.kind === "two" ? recognized.parserIds : []);
};
