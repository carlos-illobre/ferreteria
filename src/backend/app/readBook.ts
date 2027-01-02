// ADR-0025 §1–3: a supplier's file (.xlsx, .xls or .csv, RF-LP-10) as plain cells (SheetBook): each sheet by name,
// its rows as read, an empty cell as null. Every parser gets them (CU-04), and so does the anonymised sample of «Pedir
// el lector nuevo» (CU-03). Read apart and within sheetLimits (sheetApart, RNF-30).
import code from "./bookReader.cjs?raw";
import { sheetApart, type SheetFileKind } from "./sheetApart";
import { sheetLimits, type SheetLimits } from "./sheetLimits";

export type SheetCell = string | number | null;
export type SheetBook = {
  name: string;
  rows: SheetCell[][];
  // Rows of a .csv that a quote out of place swallowed, if any: the parsers do not see them (parseList).
  lostRows?: number;
  // Where its first row and its first column are in the file, from 0; absent: the first ones.
  start?: { row: number; column: number };
}[];

export interface BookLimits extends SheetLimits {
  // The titles of the columns of codes, besides the usual ones («Código», «SKU»): in a text they stay as written.
  codeTitles?: string[];
}

export const readBook = (
  bytes: Uint8Array,
  kind: SheetFileKind,
  limits: BookLimits = sheetLimits,
): Promise<SheetBook> => sheetApart<SheetBook>({ code, bytes, kind, limits });
