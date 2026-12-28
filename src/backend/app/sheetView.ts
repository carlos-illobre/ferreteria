// RF-VP-07 RF-VP-13 RF-VP-14, ADR-0059 §1–2: a supplier's file as it is seen, whatever its shape: each visible tab with
// its columns, its rows with the number they have in the file, and every cell as text written as Argentina does.
// Nothing is interpreted: no supplier's format is known here. A CSV is taken as written (guessing, SheetJS reads
// «1.234,50» as 1,2345). What the supplier hid stays out, counted. Read apart and within sheetLimits (RNF-30).
import { sheetApart, type SheetFileKind } from "./sheetApart";
import { sheetCellView, type RawSheetCell } from "./sheetCellView";
import { sheetLimits } from "./sheetLimits";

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
  // From the first row with something written to the last one, the empty ones between them too.
  rows: SheetViewRow[];
  hiddenRows: number;
  hiddenColumns: number;
}

interface RawTab extends Omit<SheetViewTab, "rows"> {
  rows: { n: number; cells: RawSheetCell[] }[];
}

// Only the cells there are, never the range a sheet says it takes. A date goes as its parts: how to write it is
// sheetCellView's. A whole number without a format goes with all its digits: a barcode as «7,79E+12» is of no use.
const code = `
const cellOf = (SSF, cell, limits) => {
  if (!cell || cell.v === undefined || cell.v === null || cell.v === "") return "";
  if (cell.t === "b") return cell.v ? "VERDADERO" : "FALSO";
  if (cell.t !== "n") return String(cell.t === "e" ? cell.w : cell.v).slice(0, limits.cellLetters);
  const date = cell.z && SSF.is_date(cell.z) ? SSF.parse_date_code(cell.v) : null;
  if (date) return { format: cell.z, date };
  const isPlain = Number.isInteger(cell.v) && (cell.z || "General") === "General";
  return { number: String(isPlain ? cell.v : cell.w).slice(0, limits.cellLetters) };
};
const tabOf = (SSF, name, sheet, limits, count) => {
  const data = sheet["!data"] || [];
  if (data.length > limits.rows) throw new Error("Too many rows.");
  const [rowFacts, columnFacts] = [sheet["!rows"] || [], sheet["!cols"] || []];
  let [last, hiddenRows, rows] = [0, 0, []];
  for (let r = 0; r < data.length; r += 1) {
    const filled = [];
    (data[r] || []).forEach((cell, c) => {
      const text = cellOf(SSF, cell, limits);
      if (text === "") return;
      filled.push([c, text]);
      if (c >= limits.columns || (count.cells += 1) > limits.cells) throw new Error("Too many cells.");
    });
    if (rowFacts[r] && rowFacts[r].hidden) { hiddenRows += filled.length ? 1 : 0; continue; }
    for (const [c] of filled) last = Math.max(last, c + 1);
    if (rows.length || filled.length) rows.push({ n: r + 1, filled });
  }
  while (rows.length && !rows[rows.length - 1].filled.length) rows.pop();
  const all = Array.from({ length: last }, (_, at) => ({ at, width: (columnFacts[at] || {}).wpx ?? null }));
  const columns = all.filter(({ at }) => !(columnFacts[at] || {}).hidden);
  const place = new Map(columns.map(({ at }, index) => [at, index]));
  return {
    name,
    columns,
    hiddenRows,
    hiddenColumns: all.length - columns.length,
    rows: rows.map(({ n, filled }) => {
      const cells = [];
      for (const [c, text] of filled) {
        if (!place.has(c)) continue;
        while (cells.length < place.get(c)) cells.push("");
        cells.push(text);
      }
      return { n, cells };
    }),
  };
};
const readSheet = ({ read, SSF }, { data, type }, limits) => {
  const options = { dense: true, raw: true, cellNF: true, cellStyles: true, cellFormula: false, cellHTML: false };
  const book = read(data, { ...options, type, sheetRows: limits.rows + 1 });
  const facts = (book.Workbook && book.Workbook.Sheets) || [];
  const count = { cells: 0 };
  return book.SheetNames.filter((_, at) => !(facts[at] && facts[at].Hidden)).map((name) =>
    tabOf(SSF, name, book.Sheets[name], limits, count),
  );
};
`;

const rowView = ({ n, cells }: RawTab["rows"][number], isCsv: boolean): SheetViewRow => {
  const seen = cells.map((cell) => sheetCellView(cell, isCsv));
  return {
    n,
    cells: seen.map(({ text }) => text),
    numbers: seen.flatMap(({ isNumber }, at) => (isNumber ? [at] : [])),
  };
};

export const sheetView = async (
  bytes: Uint8Array,
  kind: SheetFileKind,
  limits = sheetLimits,
): Promise<SheetViewTab[]> => {
  const tabs = await sheetApart<RawTab[]>({ code, bytes, kind, limits });
  return tabs.map((tab) => ({ ...tab, rows: tab.rows.map((row) => rowView(row, kind === "csv")) }));
};
