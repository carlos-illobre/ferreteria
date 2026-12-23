// ADR-0025 §3, RF-LP-02: the issue that asks for a new parser for a pending sheet: its stored file, read and
// anonymised. «Pedir el lector nuevo» opens it; without the automatic request (RNF-31) the same text is downloaded.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Selectable } from "kysely";
import { readBook } from "@backend/app/readBook";
import type { Database } from "@backend/db/schema";
import type { SheetWithFile } from "@backend/db/tables/lists";
import { anonymizeSheet } from "./anonymizeSheet";
import { parserIssue, type ParserIssue } from "./parserIssue";

export const sheetIssue = async (
  filesDir: string,
  sheet: Selectable<Database["supplier_sheet"]> & SheetWithFile,
): Promise<ParserIssue> => {
  const bytes = await readFile(join(filesDir, `${sheet.file_hash}.${sheet.file_kind}`));
  return parserIssue(sheet.file_name, anonymizeSheet(await readBook(bytes, sheet.file_kind)));
};
