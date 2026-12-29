// RF-LP-04, RF-LP-06: a waiting sheet that a new parser reads at start, with no VAT answer for its format yet,
// asks Planillas the question; answered, it is imported like an upload.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { SheetWithFile } from "@backend/db/tables/lists";
import type { VatQuestion } from "@shared/lists/types";
import { parsers } from "./parsers";
import { vatQuestion } from "./vatQuestion";
import { parseList } from "./parseList";
import { readList } from "./readList";

export const waitingVat = async (db: Kysely<Database>, filesDir: string): Promise<VatQuestion | null> => {
  const waiting = await db
    .selectFrom("supplier_sheet")
    .selectAll()
    .where("state", "=", "pending")
    .where("parser_id", "is not", null)
    .orderBy("uploaded_at")
    .$narrowType<SheetWithFile>()
    .executeTakeFirst();
  // Its parser may have been taken out since.
  const parser = parsers.find(({ id }) => id === waiting?.parser_id);
  if (!waiting || !parser) return null;
  const upload = `${waiting.file_hash}.${waiting.file_kind}`;
  const book = await readList(await readFile(join(filesDir, upload)), waiting.file_kind);
  const list = parseList(parser, book, waiting.file_name);
  return vatQuestion(db, { parserId: parser.id, list, fileName: waiting.file_name, upload });
};
