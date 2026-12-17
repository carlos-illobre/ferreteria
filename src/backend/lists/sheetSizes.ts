// RF-AN-02: what a sheet's anomaly shows of its file: each sheet's name and how many rows it has.
import type { SheetBook } from "@backend/app/readBook";

export const sheetSizes = (book: SheetBook): { name: string; rows: number }[] =>
  book.map(({ name, rows }) => ({ name, rows: rows.length }));
