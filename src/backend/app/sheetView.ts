// RF-VP-07 RF-VP-13 RF-VP-14, ADR-0059 §1–2: a supplier's file as it is seen, whatever its shape: each visible tab with
// its columns, its rows with the number they have in the file, and every cell as text written as Argentina does.
// Nothing is interpreted: no supplier's format is known here. A CSV is taken as written (guessing, SheetJS reads
// «1.234,50» as 1,2345). What the supplier hid stays out, counted. viewReader does it all in the process apart, within
// sheetLimits (RNF-30).
import { sheetApart, type SheetFileKind } from "./sheetApart";
import { sheetLimits } from "./sheetLimits";
import code from "./viewReader.cjs?raw";

export interface SheetViewRow {
  // Its number in the file.
  n: number;
  // One per column of the tab, up to the last one filled.
  cells: string[];
  // Which cells are numbers: they go to the right, and the eye hides them (RF-VP-15).
  numbers: number[];
}

export interface SheetViewTab {
  name: string;
  // Each visible column: its place in the file (0 is A) and its width in pixels, null when the file does not say.
  columns: { at: number; width: number | null }[];
  // From the first row with something written to the last one. Of the empty ones between two, only the last three go: the
  // next row's number says how many there were.
  rows: SheetViewRow[];
  hiddenRows: number;
  hiddenColumns: number;
}

export const sheetView = (
  bytes: Uint8Array,
  kind: SheetFileKind,
  limits = sheetLimits,
): Promise<SheetViewTab[]> => sheetApart<SheetViewTab[]>({ code, bytes, kind, limits });
