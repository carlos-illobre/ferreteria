// Invented files for the tests of the sheets opened to be seen (sheetView, ADR-0059 §1).
import { utils, write, type WorkBook, type WorkSheet } from "xlsx";
import { sheetView, type SheetViewTab } from "./sheetView";

type Cell = string | number | boolean | null;

export const bookOf = (sheets: Record<string, WorkSheet>): WorkBook => {
  const book = utils.book_new();
  for (const [name, sheet] of Object.entries(sheets)) utils.book_append_sheet(book, sheet, name);
  return book;
};
export const bytesOf = (book: WorkBook, bookType: "xlsx" | "biff8" = "xlsx"): Uint8Array =>
  new Uint8Array(write(book, { type: "buffer", bookType, cellStyles: true }) as Buffer);
export const sheetOf = (rows: Cell[][]): WorkSheet => utils.aoa_to_sheet(rows);
export const textsOf = ({ rows }: SheetViewTab): string[][] => rows.map(({ cells }) => cells);
export const seenTab = async (sheet: WorkSheet, bookType?: "xlsx" | "biff8"): Promise<SheetViewTab> => {
  const kind = bookType === "biff8" ? "xls" : "xlsx";
  const [tab] = await sheetView(bytesOf(bookOf({ Lista: sheet }), bookType), kind);
  return tab as SheetViewTab;
};
export const seenCsv = async (text: string | Uint8Array): Promise<SheetViewTab> => {
  const bytes = typeof text === "string" ? new TextEncoder().encode(text) : text;
  const [tab] = await sheetView(bytes, "csv");
  return tab as SheetViewTab;
};
