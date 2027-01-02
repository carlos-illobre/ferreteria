// CU-04 RF-LP-01 RF-LP-02 RF-LP-03 RF-LP-06 RF-LP-10 RF-LP-20: a sheet already uploaded is read with its recipe (takeSheet) and
// answers what Planillas shows next: imported; the question about VAT, marked with the previous answer, if its recipe does not
// know it; or kept, because no recipe reads it, two fit, or it leaves doubts a person has to settle («Importar igual» sends
// isSure). The sheet already in force is not read again. The entry of the action says which it was (RF-AU-05, ADR-0050 §1).
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { ApiError } from "@modules/request-guard/server/apiError";
import { fullCatalogGzip } from "@backend/app/fullCatalogGzip";
import { sheetOfAccount } from "@backend/app/sheetOfAccount";
import type { ImportAnswer, ImportSheet, ImportSummary, SupplierList } from "@shared/lists/types";
import { keepUnread, keepVatAsked, keepWaiting, type Keeping } from "./keepUnread";
import { listsData } from "./listsData";
import { readList } from "./readList";
import { currentRecipes } from "./recipeStore";
import type { ImportedSheet } from "./replaceSheet";
import { takeSheet, type SheetToTake, type TakenSheet } from "./takeSheet";
import { vatQuestion } from "./vatQuestion";

interface Request {
  c: Context<AppEnv>;
  request: ImportSheet;
  job: SheetToTake;
}
type Taken<Kind extends TakenSheet["kind"]> = Extract<TakenSheet, { kind: Kind }>;

const readUpload = async (filesDir: string, file: string): Promise<Uint8Array> => {
  const path = join(filesDir, file);
  if (!existsSync(path)) throw new ApiError(404, "sheet_not_found", "The sheet was not uploaded.");
  return readFile(path);
};

const keepingOf = ({ db, sheet, userId, now }: SheetToTake): Keeping => ({ db, sheet, userId, now });

// What Planillas shows, with the row the answer is about.
const unread = async (
  c: Context<AppEnv>,
  sheetId: string,
): Promise<Extract<ImportAnswer, { kind: "unread" }>> => {
  const data = await listsData(c.var.db, c.var.filesDir, c.var.clock());
  return { kind: "unread", data, list: data.lists.find((list) => list.sheetId === sheetId) as SupplierList };
};

const keep = async ({ c, job }: Request, { formatIds }: Taken<"unread">): Promise<ImportAnswer> => {
  auditSummary({ type: "lists.leftPending" });
  return unread(c, await keepUnread(keepingOf(job), { book: job.book, formatIds }));
};

const wait = async ({ c, job }: Request, taken: Taken<"waits">): Promise<ImportAnswer> => {
  auditSummary({ type: "lists.leftWaiting" });
  return unread(c, await keepWaiting(keepingOf(job), taken.wait));
};

const askVat = async ({ c, job, request }: Request, taken: Taken<"vat">): Promise<ImportAnswer> => {
  auditSummary({ type: "lists.vatAsked", isStep: true });
  const { formatId, list } = taken;
  if (job.sheet.pendingId) await keepVatAsked(keepingOf(job), formatId, job.sure);
  const { fileName, file: upload } = request;
  return {
    kind: "vat",
    question: await vatQuestion(c.var.db, { parserId: formatId, list, fileName, upload }),
  };
};

const imported = async ({ c, job }: Request, taken: Taken<"imported">): Promise<ImportAnswer> => {
  const { db, filesDir, clock } = c.var;
  // RNF-20, ADR-0029 §7: what a device would download now.
  c.var.recordMetric("catalog.bytes", (await fullCatalogGzip(db, clock())).byteLength);
  const data = await listsData(db, filesDir, clock());
  const { changedCount, newCount } = data.lastImport as ImportSummary;
  if (job.sure !== null) auditSummary({ type: "lists.importedSure" });
  auditSummary({
    counts: { prices: changedCount, newProducts: newCount },
    targets: [{ kind: "supplier", id: taken.supplierId, name: null }],
  });
  const { supplier } = taken.list;
  const list = data.lists.find((one) => one.supplier === supplier) as SupplierList;
  return { kind: "imported", data, list, changedCount };
};

const answer = (request: Request, taken: TakenSheet): Promise<ImportAnswer> => {
  if (taken.kind === "unread") return keep(request, taken);
  if (taken.kind === "waits") return wait(request, taken);
  return taken.kind === "vat" ? askVat(request, taken) : imported(request, taken);
};

type FileId = Pick<ImportedSheet, "fileHash" | "fileKind">;

// RF-LP-04: a sheet that waits keeps its row, and what was settled of it.
const sheetOf = async (
  c: Context<AppEnv>,
  { fileName, isSure }: ImportSheet,
  file: FileId,
): Promise<Pick<SheetToTake, "sheet" | "sure">> => {
  const row = await c.var.db
    .selectFrom("supplier_sheet")
    .select(["id", "uploaded_at", "wait", "sure"])
    .where("file_hash", "=", file.fileHash)
    .where("state", "=", "pending")
    .executeTakeFirst();
  if (!row) {
    const uploadedAt = c.var.clock().toISOString();
    return { sheet: { pendingId: null, ...file, fileName, uploadedAt }, sure: null };
  }
  return {
    sheet: { pendingId: row.id, ...file, fileName, uploadedAt: row.uploaded_at },
    sure: isSure ? row.wait : row.sure,
  };
};

const sheetInForce = (c: Context<AppEnv>, hash: string): Promise<{ id: string } | undefined> =>
  c.var.db
    .selectFrom("supplier_sheet")
    .select("id")
    .where("file_hash", "=", hash)
    .where("state", "=", "current")
    .executeTakeFirst();

export const importSheet = async (c: Context<AppEnv>, request: ImportSheet): Promise<ImportAnswer> => {
  const [fileHash, fileKind] = request.file.split(".") as [string, ImportedSheet["fileKind"]];
  const { db, filesDir, session, clock } = c.var;
  const inForce = await sheetInForce(c, fileHash);
  // With an answer about VAT it is: the one given before may have been wrong.
  if (inForce && request.isWithVat === null) return { ...(await unread(c, inForce.id)), isSame: true };
  const bytes = await readUpload(filesDir, request.file);
  const recipes = await currentRecipes(db);
  const book = await sheetOfAccount(session.userId, () => readList(bytes, fileKind, recipes));
  const { isWithVat } = request;
  const job: SheetToTake = {
    ...{ db, filesDir, userId: session.userId, now: clock(), book, recipes },
    ...(await sheetOf(c, request, { fileHash, fileKind })),
    vatOf: async () => (isWithVat === null ? null : { isWithVat, source: "answered" }),
  };
  return answer({ c, request, job }, await takeSheet(job));
};
