// ADR-0025 §1–3: a supplier's file (.xlsx, .xls or .csv, RF-LP-10) as plain cells (SheetBook): each sheet by name,
// its rows as read, an empty cell as null. Every parser gets them (CU-04), and so does the anonymised sample of «Pedir
// el lector nuevo» (CU-03). Read apart and within sheetLimits (sheetApart, RNF-30).
import code from "./bookReader.cjs?raw";
import { sheetApart, type SheetFileKind } from "./sheetApart";
import { sheetLimits } from "./sheetLimits";

export type SheetCell = string | number | null;
export type SheetBook = { name: string; rows: SheetCell[][] }[];

export const readBook = (bytes: Uint8Array, kind: SheetFileKind, limits = sheetLimits): Promise<SheetBook> =>
  sheetApart<SheetBook>({ code, bytes, kind, limits });
