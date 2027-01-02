// RF-LP-04, RF-LP-06: a waiting sheet that its recipe reads, with no VAT answer for its format yet, asks Planillas the
// question; answered, it is imported like an upload.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { SheetWithFile } from "@backend/db/tables/lists";
import type { VatQuestion } from "@shared/lists/types";
import { readList } from "./readList";
import { readWithRecipe } from "./readWithRecipe";
import { currentRecipes } from "./recipeStore";
import { vatQuestion } from "./vatQuestion";

export const waitingVat = async (db: Kysely<Database>, filesDir: string): Promise<VatQuestion | null> => {
  const waiting = await db
    .selectFrom("supplier_sheet")
    .selectAll()
    .where("state", "=", "pending")
    .where("parser_id", "is not", null)
    .orderBy("uploaded_at")
    .$narrowType<SheetWithFile & { parser_id: string }>()
    .executeTakeFirst();
  if (!waiting) return null;
  const recipes = await currentRecipes(db);
  const stored = recipes.find(({ formatId }) => formatId === waiting.parser_id);
  const upload = `${waiting.file_hash}.${waiting.file_kind}`;
  const book = await readList(await readFile(join(filesDir, upload)), waiting.file_kind, recipes);
  // Its recipe may be another one since.
  const list = stored ? readWithRecipe(stored.recipe, book, waiting.file_name) : null;
  return list && vatQuestion(db, { parserId: waiting.parser_id, list, fileName: waiting.file_name, upload });
};
