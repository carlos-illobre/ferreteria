// RF-LP-23 RF-LP-24 ADR-0067 §8: «En la planilla de ERPA · fila 214», from a product's detail: its supplier's row as it came, to check its
// price against it, and «Está mal».
//
//   GET  /api/lists/productRow/:productId   → ProductRow
//   GET  /api/lists/sheetView/:sheetId      → «Ver en la planilla»: the whole sheet, at rows[0].row (CU-27)
//   POST /api/lists/priceDoubt              ReportPrice      → PriceDoubt (the one there is, if it was reported already)
//   POST /api/lists/settleDoubt             SettlePrice      → ProductRow
//
// It carries the cost: only with the eye open, and the server sends it only to whoever gets the list price today («Ver productos» or «Vender»).
// «Ver en la planilla» is for whoever may see the sheets (lists.view); fileUrl («Descargar») and settling a doubt, for lists.import.
// The product says it in the catalogue of every device too (Product.isPriceDoubted).
import type { InferOutput } from "valibot";
import type { reportPriceSchema, settlePriceSchema } from "./schemas";

export type ReportPrice = InferOutput<typeof reportPriceSchema>;
export type SettlePrice = InferOutput<typeof settlePriceSchema>;

// What a cell gave of the product.
export type RowDatum = "code" | "name" | "price" | "vat" | "pack" | "offer" | "note";

export interface RowCell {
  // Its place in the file, from 0.
  column: number;
  // The supplier's own title; «Columna F» when it has none.
  title: string;
  // As the file shows it, with its decimals and its «%».
  text: string;
  isNumber: boolean;
  // Marked: the system took it from here; null: nothing.
  datum: RowDatum | null;
}

export interface SupplierRow {
  tab: string;
  // Its number in the file.
  row: number;
  cells: RowCell[];
}

export interface PriceDoubt {
  // Who reported it, by name, and when: «Hoy, 10:04».
  by: string;
  when: string;
  note: string | null;
}

export interface ProductRow {
  supplier: string;
  // The list in force: its file and the day it says or, without one, the day it was imported («14/08/2026»); null: there is none.
  list: { file: string; day: string } | null;
  // found: rows has every row with its code, and there may be more than one; notFound: its code is not in the sheet; noFile: the
  // sheet's file is not kept any more.
  state: "found" | "notFound" | "noFile";
  rows: SupplierRow[];
  // Columns of that sheet the supplier hid, which are not shown.
  hiddenColumns: number;
  // It is no longer in the supplier's list.
  isGone: boolean;
  // «Sin actualizar»: its price is the one of an older list, of this day («02/11/2026»); null: it is the one of the list in force.
  keptSince: string | null;
  // A newer sheet of that supplier that is not imported yet.
  waiting: { file: string; uploadedAt: string } | null;
  // To open the whole sheet; null: there is none, or the person may not see the sheets.
  sheetId: string | null;
  // «Descargar» (RF-LP-18); null: the person may not.
  fileUrl: string | null;
  doubt: PriceDoubt | null;
}
