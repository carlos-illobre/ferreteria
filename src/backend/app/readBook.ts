// ADR-0025 §1–3: a supplier's file (.xlsx, .xls or .csv, RF-LP-10) read with SheetJS into plain cells (SheetBook):
// each sheet by name, its rows as read, an empty cell as null. Every parser gets them (CU-04), and so does the
// anonymised sample of «Pedir el lector nuevo» (CU-03). A CSV is text: UTF-8 when it is valid UTF-8, else
// Windows-1252 (what spreadsheets save on Windows), so accents arrive as written.
import { read, utils, type WorkSheet } from "xlsx";

export type SheetCell = string | number | null;
export type SheetBook = { name: string; rows: SheetCell[][] }[];

const csvText = (bytes: Uint8Array): string => {
  const utf8 = new TextDecoder("utf-8").decode(bytes);
  return utf8.includes("\uFFFD") ? new TextDecoder("windows-1252").decode(bytes) : utf8;
};

export const readBook = (bytes: Uint8Array, kind: "xlsx" | "xls" | "csv"): SheetBook => {
  const workbook = kind === "csv" ? read(csvText(bytes), { type: "string" }) : read(bytes);
  return workbook.SheetNames.map((name) => ({
    name,
    rows: utils.sheet_to_json<SheetCell[]>(workbook.Sheets[name] as WorkSheet, {
      header: 1,
      raw: true,
      defval: null,
    }),
  }));
};
