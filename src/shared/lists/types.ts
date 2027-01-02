// What Planillas and Historial de precios exchange with the backend (CU-04, CU-05, RF-LP-07).
import type { InferOutput } from "valibot";
import type { importSheetSchema } from "./schemas";
import type { SheetPath, UnfinishedSheet } from "./sheetPathTypes";

// RF-LP-06: a sheet already uploaded, to import; isWithVat is the answer to the VAT question, null while
// not asked.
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
  // ADR-0067 §5: why a pending sheet is not imported until someone says so.
  wait?: SheetWait;
  // ADR-0067 §6: how the list read compares with the old reader's; absent when none knows it.
  control?: SheetControl;
}

// A sheet that could be read but leaves doubts: the prices in force are not touched until a person is sure.
export interface SheetWait {
  // Whose list it looks like.
  supplier: string;
  // Each doubt, in words.
  doubts: string[];
  // ADR-0067 §6: what differs from the old reader, when that is one of them.
  control?: SheetControl;
}

// The same sheet read by the recipe and by the old reader, while they are being tried.
export interface SheetControl {
  productCount: number;
  differenceCount: number;
  // The first ones.
  differences: ControlDifference[];
}

// A datum that the recipe and the old reader read in two ways, as a person reads it.
export interface ControlDifference {
  // The product's name; or «Toda la lista».
  product: string;
  // «Precio», «Oferta»…
  what: string;
  recipe: string;
  reader: string;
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

// The question when a file does not say whether its prices include VAT (CU-04 step 3).
export interface VatQuestion {
  supplier: string;
  file: string;
  readCount: number;
  // The answer given for the previous list of this format, marked from the start; null on its first list.
  previousHasVat: boolean | null;
  previousNote: string;
  // A few rows of the file: code and what was read.
  sample: [string, string][];
  // The file as the server stored it, to import it with the answer.
  upload?: string;
}

// Planillas (P-12): the lists in force and the files waiting, the past imports and what the last one changed.
export interface ListsData {
  lists: SupplierList[];
  pastImports: PriceImport[];
  // null while nothing was imported.
  lastImport: ImportSummary | null;
  // RF-LP-04, RF-LP-06: a waiting sheet a new parser reads, but whose VAT nobody answered for its format yet.
  vatQuestion: VatQuestion | null;
  // «Sin terminar» (ADR-0067 §7): the sheets on their way; absent while the server has none of that path.
  unfinished?: UnfinishedSheet[];
}

// What an import ends in (CU-04): imported, waiting for the VAT answer (step 3), or not read (no parser or two,
// alternative flows) or waiting for someone to be sure (list.wait); list is the file as Planillas now shows it.
export type ImportAnswer =
  | { kind: "imported"; data: ListsData; list: SupplierList; changedCount: number }
  | { kind: "vat"; question: VatQuestion }
  // isSame: it is the sheet already in force, and nothing was done.
  // inForce: who uploaded it and when, «02/12».
  | {
      kind: "unread";
      data: ListsData;
      list: SupplierList;
      isSame?: true;
      inForce?: { by: string | null; on: string };
    }
  // A format nobody knows: «Recibida, la estamos procesando». The rest comes by listSheetChanged.
  | { kind: "received"; data: ListsData; path: SheetPath };
