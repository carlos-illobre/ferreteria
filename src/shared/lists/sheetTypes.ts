// CU-27, ADR-0059: a supplier's sheet as the server sends it to be seen: its cells as text, and the little Ferrebress
// knows of it: which row is the header and which product each row is.

// A product written in a row, and the columns its block takes (places in the tab's columns, both included).
export interface SheetProduct {
  id: string;
  from: number;
  to: number;
}

export interface SheetRow {
  // Its number in the file.
  n: number;
  // One per column of the tab, up to the last one filled.
  cells: string[];
  // Which cells are numbers: they go to the right, and the eye hides them (RF-VP-15).
  numbers: number[];
  // Absent in a row that is no product: a letterhead, a group, a row the parser could not read (RF-VP-24).
  products?: SheetProduct[];
}

export interface SheetTab {
  name: string;
  // Each visible column: its place in the file (0 is A) and its width in pixels, null when the file does not say.
  columns: { at: number; width: number | null }[];
  // From the first row with something written to the last one. Of the empty ones between two, only the last three: the
  // next row's number says how many there were.
  rows: SheetRow[];
  // What the supplier hid: only how much (RF-VP-14).
  hiddenRows: number;
  hiddenColumns: number;
  // Which of its rows is the header; null when it is not known (RF-VP-09).
  head: number | null;
  // The column with the products' names; null when there is none, or more than one.
  nameColumn: number | null;
}

export interface SheetViewData {
  // null while no parser said whose it is.
  supplier: string | null;
  file: string;
  // When it was imported, or uploaded if it was not: «Hoy, 09:12», «25/11».
  when: string;
  tabs: SheetTab[];
  // RF-LP-18: where the file is downloaded from; absent for whoever only sees the sheets (RF-VP-31).
  fileUrl?: string;
}
