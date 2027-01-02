// CU-04 steps 4–5, RF-LP-06 ADR-0067 §3 §7: a sheet without a doubt left is imported, with what is known of its VAT: what it says, what a
// person just said or what was answered for its format before. With a draft, its recipe is from now on the one of its format.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { ReadSheet } from "../apart/jobTypes";
import { importList, ListMoved } from "../importList";
import type { NewRecipe } from "../recipeStore";
import type { SheetFacts } from "../replaceSheet";
import { isRemembered } from "../settle/causeTypes";
import { waitStep } from "./importWait";
import type { PathRun, ShownStep } from "./pathTypes";
import { formatOf } from "./readSheet";
import { resultOf } from "./resultOf";

const previousVat = async (db: Kysely<Database>, formatId: string): Promise<SheetFacts["vat"] | null> => {
  const previous = await db
    .selectFrom("parser_vat")
    .select("is_with_vat")
    .where("parser_id", "=", formatId)
    .executeTakeFirst();
  return previous ? { isWithVat: previous.is_with_vat === 1, source: "previous" } : null;
};

const vatOf = (
  { db, work }: PathRun,
  { isWithVat, formatId }: ReadSheet,
): Promise<SheetFacts["vat"] | null> => {
  const isSaid = work.rulings.some(({ kind }) => kind === "vat" || kind === "newVat");
  if (isWithVat === null) return previousVat(db, formatId);
  return Promise.resolve({ isWithVat, source: isSaid ? "answered" : "sheet" });
};

const newRecipeOf = ({ work, sheet }: PathRun, { supplier }: ReadSheet): NewRecipe | null =>
  work.draft && {
    formatId: formatOf(work, sheet),
    recipe: { ...work.draft.recipe, supplier },
    second: { ...work.draft.second, supplier },
    rulings: work.rulings.filter(isRemembered),
    ...{ told: work.told, model: work.draft.model },
  };

// null: nobody knows whether its prices include VAT; moved: the list in force is another one by now.
export const importRead = async (run: PathRun, read: ReadSheet): Promise<ShownStep | "moved" | null> => {
  const { db, filesDir, clock, sheet, work, userId } = run;
  const vat = await vatOf(run, read);
  if (!vat) return null;
  const wait = waitStep(run);
  if (wait) return wait;
  const newRecipe = newRecipeOf(run, read);
  const importId = await importList({
    ...{ db, filesDir, userId, now: clock(), read, vat, newRecipe },
    rulings: newRecipe ? [] : work.rulings,
    against: work.against,
    sheet: {
      ...{ id: sheet.id, fileHash: sheet.file_hash, fileName: sheet.file_name },
    },
  }).catch((error: unknown) => {
    if (error instanceof ListMoved) return null;
    throw error;
  });
  if (importId === null) return "moved";
  return { kind: "imported", result: await resultOf(run, importId) };
};
