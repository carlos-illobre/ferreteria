// ADR-0025 §1–2: a supplier's file (.xlsx, .xls or .csv, RF-LP-10) read with SheetJS into the plain cells every
// parser gets (SheetBook): each sheet by name, its rows as read, an empty cell as null. A CSV is text: UTF-8 when it
// is valid UTF-8, else Windows-1252 (what spreadsheets save on Windows), so accents arrive as written.
import { read, utils, type WorkSheet } from "xlsx";
import type { SheetBook } from "./parserContract";

type Cell = SheetBook[number]["rows"][number][number];

const csvText = (bytes: Uint8Array): string => {
  const utf8 = new TextDecoder("utf-8").decode(bytes);
  return utf8.includes("\uFFFD") ? new TextDecoder("windows-1252").decode(bytes) : utf8;
};

export const readBook = (bytes: Uint8Array, kind: "xlsx" | "xls" | "csv"): SheetBook => {
  const workbook = kind === "csv" ? read(csvText(bytes), { type: "string" }) : read(bytes);
  return workbook.SheetNames.map((name) => ({
    name,
    rows: utils.sheet_to_json<Cell[]>(workbook.Sheets[name] as WorkSheet, {
      header: 1,
      raw: true,
      defval: null,
    }),
  }));
};
