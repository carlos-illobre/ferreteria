// CU-04 steps 4–5, RF-LP-06, RF-LP-07, RF-LP-18: a list read by its parser goes into the catalog in one
// transaction: the supplier it declares (created the first time, RF-LP-03), its products, the import and its
// history, the VAT answer of its format and its sheet in force. The previous sheet's file goes afterwards, and the
// devices are told the catalog changed.
// Used by the import and by the retry of the pending sheets at start (RF-LP-04).
import type { Kysely, Transaction } from "kysely";
import type { Database } from "@backend/db/schema";
import { closeAnomaly } from "@backend/app/closeAnomaly";
import { deleteFile } from "@backend/app/deleteFile";
import { events } from "@backend/app/events";
import { newId } from "@backend/app/newId";
import { readParams } from "@backend/app/readParams";
import type { SheetControl } from "@shared/lists/types";
import { applyList } from "./applyList";
import type { ParsedList } from "./parsedList";
import { knowColumns } from "./recipeStore";
import { replaceSheet, type ImportedSheet, type SheetFacts } from "./replaceSheet";
import { saveImport } from "./saveImport";
import { saveVatAnswer } from "./saveVatAnswer";

export interface Importing {
  db: Kysely<Database>;
  filesDir: string;
  userId: string | null;
  now: Date;
  sheet: ImportedSheet;
  // The format's, as in parser_vat, and the version of its recipe that read it (ADR-0067 §3).
  parserId: string;
  recipeId: string;
  // The columns nobody knew: a person said to go on without them.
  newColumns: string[];
  control: SheetControl | null;
  list: ParsedList;
  vat: SheetFacts["vat"];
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

const write = async (
  trx: Transaction<Database>,
  importing: Importing,
): Promise<{ unused: string[]; version: number | null; supplierId: string }> => {
  const { list, now, userId, recipeId } = importing;
  const supplierId = await supplierOf(trx, list.supplier, now);
  const params = await readParams(trx);
  const { isWithVat } = importing.vat;
  const terms = { isWithVat, generalVatE2: params.vat / 100, symbolicE4: params.symbolic };
  const applied = await applyList(trx, { supplierId, list, terms, now });
  const productCount = new Set(list.products.map(({ code }) => code)).size;
  const supplier = { id: supplierId, name: list.supplier };
  const { fileName, fileHash } = importing.sheet;
  const record = { supplier, fileName, fileHash, productCount, applied, params, userId, now };
  await saveImport(trx, { ...record, unreadRows: list.unreadRows, isWithVat: terms.isWithVat });
  if (importing.vat.source === "answered")
    await saveVatAnswer(trx, {
      parserId: importing.parserId,
      supplier: list.supplier,
      isWithVat: importing.vat.isWithVat,
      userId,
      now,
    });
  await knowColumns(trx, recipeId, { columns: importing.newColumns, userId, now });
  if (importing.sheet.pendingId) await settlePending(trx, importing.sheet.pendingId, now);
  const offerCount = list.products.filter(({ offerPriceE4 }) => offerPriceE4 !== null).length;
  const facts = {
    supplierId,
    parserId: importing.parserId,
    productCount,
    offerCount,
    vat: importing.vat,
    recipeId,
    control: importing.control,
    now,
  };
  return { unused: await replaceSheet(trx, importing.sheet, facts), version: applied.version, supplierId };
};

// The devices hear of the new version once the transaction commits (ADR-0029 §3). Returns the supplier's id.
export const importList = async (importing: Importing): Promise<string> => {
  const { unused, version, supplierId } = await importing.db
    .transaction()
    .execute((trx) => write(trx, importing));
  for (const name of unused) await deleteFile(importing.filesDir, name);
  if (version !== null) events.sendAll("catalogChanged", { version });
  return supplierId;
};
