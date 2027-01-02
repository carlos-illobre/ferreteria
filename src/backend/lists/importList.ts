// CU-04 steps 4–5, RF-LP-06, RF-LP-07, RF-LP-18, RF-LP-22: a list that was read without a doubt goes into the catalog in one transaction:
// its supplier (created the first time, RF-LP-03), its products, checked against the sheet once saved, the import and its history,
// the VAT answer of its format, what people said of it and its sheet in force. The previous sheet's file goes afterwards, and the
// devices are told the catalog changed.
import type { Kysely, Transaction } from "kysely";
import { closeAnomaly } from "@backend/app/closeAnomaly";
import { deleteFile } from "@backend/app/deleteFile";
import { events } from "@backend/app/events";
import { newId } from "@backend/app/newId";
import { readParams } from "@backend/app/readParams";
import type { Database } from "@backend/db/schema";
import type { ReadSheet } from "./apart/jobTypes";
import { applyList } from "./applyList";
import { checkSaved } from "./checkSaved";
import { rememberRulings, saveRecipe, type NewRecipe } from "./recipeStore";
import { replaceSheet, type CheckedSheet, type ImportedSheet, type SheetFacts } from "./replaceSheet";
import { saveImport } from "./saveImport";
import { saveVatAnswer } from "./saveVatAnswer";
import type { Ruling } from "./settle/causeTypes";

export interface Importing {
  db: Kysely<Database>;
  filesDir: string;
  // null: at start, by itself.
  userId: string | null;
  now: Date;
  sheet: ImportedSheet;
  read: ReadSheet;
  vat: SheetFacts["vat"];
  // What was said of this sheet.
  rulings: Ruling[];
  // A recipe written for this sheet: with it imported, it is the one of its format.
  newRecipe: NewRecipe | null;
}

export interface ImportedList {
  supplierId: string;
  sheetId: string;
  importId: string;
}

const supplierOf = async (trx: Transaction<Database>, name: string, now: Date): Promise<string> => {
  const known = await trx.selectFrom("supplier").select("id").where("name", "=", name).executeTakeFirst();
  if (known) return known.id;
  const id = newId(now);
  await trx.insertInto("supplier").values({ id, name, created_at: now.toISOString() }).execute();
  return id;
};

// RF-LP-04: the pending sheet's anomaly closes and its request, if any, says the new parser imported it.
const settlePending = async (trx: Transaction<Database>, pendingId: string, now: Date): Promise<void> => {
  await closeAnomaly(trx, { type: "sheetWithoutParser", key: pendingId, now });
  await trx
    .updateTable("supplier_sheet")
    .set({ parser_request_state: "imported" })
    .where("id", "=", pendingId)
    .where("parser_requested_at", "is not", null)
    .execute();
};

// The list itself: its products, checked, and the import with its history.
const writeList = async (
  trx: Transaction<Database>,
  { read, sheet, vat, now, userId }: Importing,
): Promise<{ supplierId: string; importId: string; version: number | null; cellCount: number }> => {
  const { supplier, products, kept } = read;
  const supplierId = await supplierOf(trx, supplier, now);
  const params = await readParams(trx);
  const { isWithVat } = vat;
  const terms = { isWithVat, generalVatE2: params.vat / 100, symbolicE4: params.symbolic };
  const applied = await applyList(trx, { supplierId, products, kept, terms, now });
  const cellCount = await checkSaved(trx, supplierId, read);
  const importId = await saveImport(trx, {
    ...{ supplier: { id: supplierId, name: supplier }, fileName: sheet.fileName, fileHash: sheet.fileHash },
    ...{ productCount: products.length, unreadRows: read.unread.length, isWithVat, applied, params },
    ...{ userId, now },
  });
  return { supplierId, importId, version: applied.version, cellCount };
};

const recipeOf = async (
  trx: Transaction<Database>,
  { read, newRecipe, rulings, now }: Importing,
): Promise<string | null> => {
  const recipeId = newRecipe ? await saveRecipe(trx, newRecipe, now) : read.recipeId;
  if (recipeId) await rememberRulings(trx, recipeId, rulings);
  return recipeId;
};

const checkedOf = ({ read }: Importing, cellCount: number): CheckedSheet => {
  const names = new Map(read.gone.map(({ code, name }) => [code, name]));
  return {
    ...{ cellCount, secondBy: read.secondBy, differenceCount: read.differenceCount },
    ...{ unread: read.unread, kept: read.kept, gone: [...names].map(([code, name]) => ({ code, name })) },
  };
};

const write = async (
  trx: Transaction<Database>,
  importing: Importing,
): Promise<ImportedList & { unused: string[]; version: number | null }> => {
  const { read, vat, sheet, userId, now } = importing;
  const { supplierId, importId, version, cellCount } = await writeList(trx, importing);
  const answer = { parserId: read.formatId, supplier: read.supplier, isWithVat: vat.isWithVat, userId, now };
  if (vat.source === "answered") await saveVatAnswer(trx, answer);
  const recipeId = await recipeOf(trx, importing);
  if (sheet.pendingId) await settlePending(trx, sheet.pendingId, now);
  const { unused, sheetId } = await replaceSheet(trx, sheet, {
    ...{ supplierId, parserId: read.formatId, productCount: read.products.length, vat, recipeId, now },
    offerCount: read.products.filter(({ offerPriceE4 }) => offerPriceE4 !== null).length,
    checked: checkedOf(importing, cellCount),
  });
  return { supplierId, importId, version, unused, sheetId };
};

// The devices hear of the new version once the transaction commits (ADR-0029 §3).
export const importList = async (importing: Importing): Promise<ImportedList> => {
  const { unused, version, ...imported } = await importing.db
    .transaction()
    .execute((trx) => write(trx, importing));
  for (const name of unused) await deleteFile(importing.filesDir, name);
  if (version !== null) events.sendAll("catalogChanged", { version });
  return imported;
};
