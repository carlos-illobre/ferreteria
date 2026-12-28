// ADR-0025 §1–3: a supplier's file (.xlsx, .xls or .csv, RF-LP-10) as plain cells (SheetBook): each sheet by name,
// its rows as read, an empty cell as null. Every parser gets them (CU-04), and so does the anonymised sample of «Pedir
// el lector nuevo» (CU-03). Read apart and within sheetLimits (sheetApart, RNF-30).
import { sheetApart, type SheetFileKind } from "./sheetApart";
import { sheetLimits } from "./sheetLimits";

export type SheetCell = string | number | null;
export type SheetBook = { name: string; rows: SheetCell[][] }[];

const code = `
const readSheet = ({ read, utils }, { data, type }, limits) => {
  const book = read(data, { type, sheetRows: limits.rows + 1 });
  return book.SheetNames.map((name) => {
    const rows = utils.sheet_to_json(book.Sheets[name], { header: 1, raw: true, defval: null });
    if (rows.length > limits.rows) throw new Error("Too many rows.");
    return { name, rows };
  });
};
`;

export const readBook = (bytes: Uint8Array, kind: SheetFileKind, limits = sheetLimits): Promise<SheetBook> =>
  sheetApart<SheetBook>({ code, bytes, kind, limits });
