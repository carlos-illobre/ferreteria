// ADR-0025 §2–3: a pending supplier's file (.xlsx, .xls or .csv) read with SheetJS into plain cells, to build the
// anonymised sample of «Pedir el lector nuevo». A CSV is UTF-8 when it is valid UTF-8, else Windows-1252.
import { read, utils, type WorkSheet } from "xlsx";

export type SheetCell = string | number | null;
export type SheetCells = { name: string; rows: SheetCell[][] }[];

const csvText = (bytes: Uint8Array): string => {
  const utf8 = new TextDecoder("utf-8").decode(bytes);
  return utf8.includes("\uFFFD") ? new TextDecoder("windows-1252").decode(bytes) : utf8;
};

export const sheetCells = (bytes: Uint8Array, kind: "xlsx" | "xls" | "csv"): SheetCells => {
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
