// Tests only: an invented file opened by the two programs, and the .xlsx of one sheet with its XML changed by hand, as the programs that write lists
// badly leave it.
import { expect } from "vitest";
import * as xlsx from "xlsx";
import { readBoth } from "../settle/fileFixtures";
import { compareReaders, type ReaderDifference } from "./compareReaders";
import { otherReading } from "./otherReading";
import type { OtherBook } from "./rawTypes";

export const differencesOf = async (
  bytes: Uint8Array,
  kind: "xlsx" | "xls" = "xlsx",
): Promise<ReaderDifference[]> => {
  const other = await otherReading(bytes, kind);
  // A file it does not open says why.
  expect(other).not.toHaveProperty("why");
  const { raw, tabs: seen } = readBoth(bytes);
  return compareReaders({ raw, seen, other: JSON.parse((other as { text: string }).text) as OtherBook });
};

type Change = (xml: string) => string;

const { CFB } = xlsx;

// Each part of the zip by its path: «xl/worksheets/sheet1.xml».
export const withParts = (bytes: Uint8Array, changes: Record<string, Change>): Uint8Array => {
  const zip = CFB.read(Buffer.from(bytes), { type: "buffer" });
  for (const [path, change] of Object.entries(changes)) {
    const at = zip.FullPaths.findIndex((full: string) => full.endsWith(path));
    const file = zip.FileIndex[at] as { content: Buffer; size: number };
    file.content = Buffer.from(change(Buffer.from(file.content).toString("utf8")));
    file.size = file.content.byteLength;
  }
  return CFB.write(zip, { type: "buffer", fileType: "zip" } as never) as Uint8Array;
};

// The rows of a sheet written as they are, over the styles of an invented book.
export const withSheetData = (data: string, more = "", before = ""): Uint8Array => {
  const book = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(book, xlsx.utils.aoa_to_sheet([["x"]]), "Lista");
  const bytes = xlsx.write(book, { type: "buffer", bookType: "xlsx" }) as Uint8Array;
  const main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  return withParts(bytes, {
    "sheet1.xml": () =>
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="${main}">${before}<sheetData>${data}</sheetData>${more}</worksheet>`,
  });
};
