// RF-LP-22 ADR-0067 §5: a file's cells as each of the two programs that open it says them: readSheet.py and rawCells.cjs.
// A number comes with its format: as it is written, or its place among the formats of the file.
export type RawCell<Format> =
  [column: number, value: string | boolean] | [column: number, value: number, format: Format];

// From 1, as the spreadsheet counts them; columns, from 0.
export type RawRow<Format> = [row: number, cells: RawCell<Format>[]];
// Both ends included.
export type Merge = [fromRow: number, fromColumn: number, toRow: number, toColumn: number];

export interface RawTab<Format = string> {
  name: string;
  merges: Merge[];
  rows: RawRow<Format>[];
}

export interface OtherTab extends RawTab<number> {
  hidden: boolean;
  hiddenRows: number[];
  hiddenColumns: [from: number, to: number][];
}

export interface OtherBook {
  tabs: OtherTab[];
  formats: string[];
}
