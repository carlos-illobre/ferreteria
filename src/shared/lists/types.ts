// What Planillas and Historial de precios exchange with the backend (CU-04, CU-05, RF-LP-07).
import type { InferOutput } from "valibot";
import type { importSheetSchema } from "./schemas";
import type { SheetPath, SheetStep, UnfinishedSheet } from "./sheetPathTypes";

// A sheet already uploaded, to import.
export type ImportSheet = InferOutput<typeof importSheetSchema>;

// new: the one just imported; current: in force; pending: no reader knows its format yet (RF-LP-04);
// rejected: two readers recognise it, so it is not imported.
export type SupplierListState = "new" | "current" | "pending" | "rejected";

// The list in force of a supplier, or a file that is waiting (P-12).
export interface SupplierList {
  // null while no reader has said whose it is.
  supplier: string | null;
  file: string;
  importedAt: string;
  productCount: number;
  offerCount: number;
  // «Sin IVA» and where that comes from (RF-LP-05, RF-LP-06); null for a file not read.
  vat: { label: string; source: string } | null;
  state: SupplierListState;
  // The new reader asked for this format (RF-LP-02, RF-LP-04); absent when none was asked.
  parserRequest?: ParserRequest;
  // CU-27: the sheet its name opens; absent when its file was missing at start (RF-VP-06).
  sheetId?: string;
  // RF-LP-18: where the file is downloaded from, as it was uploaded; absent when the file was missing at start
  // (RF-CF-07).
  fileUrl?: string;
  // ADR-0067 §7: where one that is not imported yet is; absent for a list in force.
  step?: SheetStep["kind"];
  // RF-LP-22: «Coinciden N de N celdas de datos»: how many of the sheet were checked against what was saved; absent: before this.
  checkedCells?: number;
}

// A new reader asked for an unknown format: waiting for it, it arrived and does not recognise the
// file, or it arrived and imported it (RF-LP-02, RF-LP-04).
export interface ParserRequest {
  // «11/12».
  on: string;
  state: "waiting" | "notRecognized" | "imported";
}

// A product whose list price changed between two imports of its supplier (RF-LP-07).
export interface PriceChange {
  name: string;
  code: string;
  // null: it is new in this list.
  before: number | null;
  // null: it is no longer in the list (discontinued).
  now: number | null;
  // The product in the catalog, when it is one of the mocks.
  productId?: string;
}

// One import of a supplier's list, compared with the previous one of the same supplier.
export interface PriceImport {
  id: string;
  supplier: string;
  file: string;
  importedAt: string;
  productCount: number;
  newCount: number;
  upCount: number;
  downCount: number;
  goneCount: number;
  // Average change of the prices, in percent; null on the supplier's first list (nothing to compare).
  averageChange: number | null;
}

// What the summary of an import tells (CU-04 step 5).
export interface ImportSummary {
  supplier: string;
  when: string;
  newCount: number;
  changedCount: number;
  upCount: number;
  goneCount: number;
  unreadCount: number;
  // null on the supplier's first list: nothing to compare with.
  averageChange: number | null;
  // The ones that rose the most.
  topRises: PriceChange[];
}

// Planillas (P-12): the lists in force and the files waiting, the past imports and what the last one changed.
export interface ListsData {
  lists: SupplierList[];
  pastImports: PriceImport[];
  // null while nothing was imported.
  lastImport: ImportSummary | null;
  // «Sin terminar» (ADR-0067 §7): the sheets on their way, newest first.
  unfinished: UnfinishedSheet[];
}

// What an import ends in (CU-04): imported; the sheet already in force, so nothing was done; or received: it is on its way, because nobody
// knows its format («Recibida, la estamos procesando») or it has something to ask. The rest comes by listSheetChanged.
export type ImportAnswer =
  | { kind: "imported"; data: ListsData; list: SupplierList; changedCount: number }
  // inForce: who uploaded it, if it is known, and when, «02/12».
  | { kind: "same"; data: ListsData; list: SupplierList; inForce: { by: string | null; on: string } }
  | { kind: "received"; data: ListsData; path: SheetPath };
