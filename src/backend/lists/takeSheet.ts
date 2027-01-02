// CU-04 RF-LP-01 to RF-LP-07 ADR-0067 §4 §5: the one path of a sheet, uploaded now or waiting since before: its recipe reads it; if
// it leaves doubts nobody settled, it waits; if nobody knows whether its prices include VAT, that is asked; if not, it is
// imported. The prices in force change only at the end.
import type { Kysely } from "kysely";
import type { SheetBook } from "@backend/app/readBook";
import type { Database } from "@backend/db/schema";
import { countText } from "@modules/es-ar/shared/countText";
import type { SheetControl, SheetWait } from "@shared/lists/types";
import { controlReading } from "./controlReading";
import { importDoubts } from "./importDoubts";
import { importList } from "./importList";
import type { ParsedList } from "./parsedList";
import { readWithRecipe } from "./readWithRecipe";
import { newColumns, tableColumns } from "./recipe/tableColumns";
import type { StoredRecipe } from "./recipeStore";
import { recognizeSheet } from "./recognizeSheet";
import type { ImportedSheet, SheetFacts } from "./replaceSheet";

export interface SheetToTake {
  db: Kysely<Database>;
  filesDir: string;
  // null: at start, by itself.
  userId: string | null;
  now: Date;
  sheet: ImportedSheet;
  book: SheetBook;
  recipes: StoredRecipe[];
  // The doubts a person already settled (SheetWait as it was stored).
  sure: string | null;
  // RF-LP-06: what is known of the VAT of a format whose sheet does not say it.
  vatOf: (formatId: string) => Promise<SheetFacts["vat"] | null>;
}

export type TakenSheet =
  // Empty: no recipe reads it; two or more fit.
  | { kind: "unread"; formatIds: string[] }
  | { kind: "waits"; wait: SheetWait }
  | { kind: "vat"; formatId: string; list: ParsedList }
  | { kind: "imported"; supplierId: string; list: ParsedList };

type Read = { recipe: StoredRecipe; list: ParsedList; control: SheetControl | null };

const importRead = async (job: SheetToTake, { recipe, list, control }: Read): Promise<TakenSheet> => {
  const { db, filesDir, userId, now, sheet, book } = job;
  const vat = list.isWithVat === null ? await job.vatOf(recipe.formatId) : null;
  if (list.isWithVat === null && !vat) return { kind: "vat", formatId: recipe.formatId, list };
  const supplierId = await importList({
    ...{ db, filesDir, userId, now, sheet, list },
    parserId: recipe.formatId,
    recipeId: recipe.id,
    newColumns: newColumns(tableColumns(recipe.recipe, book), recipe.columns),
    control,
    vat: vat ?? { isWithVat: list.isWithVat === true, source: "sheet" },
  });
  return { kind: "imported", supplierId, list };
};

// While the old readers are the control, a list they read in another way is a doubt more.
const waitOf = ({ supplier }: ParsedList, doubts: string[], control: SheetControl | null): SheetWait => {
  const count = control?.differenceCount ?? 0;
  if (!control || !count) return { supplier, doubts };
  const words = `La receta y el lector de antes no leen lo mismo: ${countText(count, "diferencia", { hasThousands: true })}.`;
  return { supplier, doubts: [...doubts, words], control };
};

const takeRead = async (job: SheetToTake, recipe: StoredRecipe): Promise<TakenSheet> => {
  const { db, book, sheet } = job;
  const { fileName, fileHash } = sheet;
  const list = readWithRecipe(recipe.recipe, book, fileName);
  if (!list) return { kind: "unread", formatIds: [] };
  const control = controlReading(list, book, fileName);
  const wait = waitOf(list, await importDoubts(db, { recipe, book, list, fileName, fileHash }), control);
  if (wait.doubts.length && JSON.stringify(wait) !== job.sure) return { kind: "waits", wait };
  return importRead(job, { recipe, list, control });
};

export const takeSheet = async (job: SheetToTake): Promise<TakenSheet> => {
  const { book, sheet } = job;
  const recognized = await recognizeSheet(job.db, job.recipes, { book, fileName: sheet.fileName });
  if (recognized.kind === "one") return takeRead(job, recognized.recipe);
  return { kind: "unread", formatIds: recognized.kind === "two" ? recognized.formatIds : [] };
};
