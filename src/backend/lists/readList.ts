// RF-LP-10, ADR-0025 §1: a supplier's file for the parsers, with the title of each one's column of codes, that keeps them as
// they are written.
import { readBook, type SheetBook } from "@backend/app/readBook";
import type { SheetFileKind } from "@backend/app/sheetApart";
import { sheetLimits } from "@backend/app/sheetLimits";
import { parsers } from "./parsers";

export const readList = (bytes: Uint8Array, kind: SheetFileKind): Promise<SheetBook> =>
  readBook(bytes, kind, { ...sheetLimits, codeTitles: parsers.map(({ codeTitle }) => codeTitle) });
