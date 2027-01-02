// RF-LP-03 ADR-0067 §4: whose list a sheet is: of the recipe whose tables it has and that reads something of it; if two do, of the supplier
// that has those products in force.
import type { SheetBook } from "@backend/app/readBook";
import type { SheetViewTab } from "@backend/app/sheetView";
import { importRules } from "../importRules";
import type { RawTab } from "../otherReader/rawTypes";
import { readerList } from "../readerList";
import type { Recipe } from "../recipe/recipeTypes";
import { RecipeError } from "../recipe/recipeError";
import { runRecipe, type RecipeReading } from "../recipe/runRecipe";
import { isOfFormat } from "../recipe/tableColumns";
import { sameCodes } from "../settle/sameCodes";
import type { JobRecipe, SheetJobInput, SheetOutcome } from "./jobTypes";

export interface SheetJob extends SheetJobInput {
  book: SheetBook;
  // null: it can not be shown.
  tabs: SheetViewTab[] | null;
  // As SheetJS has them, before any rule of ours.
  raw: RawTab[];
}

export interface Read {
  recipe: JobRecipe;
  reading: RecipeReading;
}

type Chosen = Read | Extract<SheetOutcome, { kind: "none" | "two" }>;

// Whether the list has most of what its supplier has in force: two may write the same titles.
const hasItsProducts = ({ inForce }: SheetJob, { recipe, reading }: Read): boolean => {
  const codes = (inForce[recipe.recipe.supplier]?.products ?? []).map(({ code }) => code);
  const found = reading.list.products.map(({ code }) => code);
  const [same, own] = [sameCodes(codes, found), new Set(found)];
  const kept = codes.filter((code) => own.has(same(code))).length;
  return codes.length > 0 && kept >= codes.length * importRules.keptShare;
};

// What the recipe reads of it, or why it does not fit.
export const tryRun = (recipe: Recipe, { book, fileName }: SheetJob): RecipeReading | string => {
  try {
    return runRecipe(recipe, book, fileName);
  } catch (error) {
    if (error instanceof RecipeError) return error.message;
    throw error;
  }
};

const tryRecipe = (job: SheetJob, recipe: JobRecipe): Read | string => {
  const reading = tryRun(recipe.recipe, job);
  if (typeof reading === "string") return reading;
  const isEmpty = !reading.list.products.length && !reading.unread.length;
  return isEmpty ? "No leyó ningún producto." : { recipe, reading };
};

const isRead = (read: Read | string): read is Read => typeof read !== "string";

const fittingOf = ({ isDraft, recipes, book }: SheetJob): JobRecipe[] =>
  isDraft ? recipes : recipes.filter(({ recipe }) => isOfFormat(recipe, book));

const noneOf = ({ book, fileName }: SheetJob, tried: (Read | string)[]): Chosen => {
  const fault = tried.find((one) => typeof one === "string") ?? null;
  return { kind: "none", reader: readerList(book, fileName)?.formatId ?? null, fault };
};

// The reading of the recipe the sheet is of; of two, the one whose products it has.
export const chooseRecipe = (job: SheetJob): Chosen => {
  const tried = fittingOf(job).map((recipe) => tryRecipe(job, recipe));
  const reads = tried.filter(isRead);
  const [only, another] = reads;
  if (!only) return noneOf(job, tried);
  if (!another) return only;
  const theirs = reads.filter((read) => hasItsProducts(job, read));
  const [own] = theirs;
  if (own && theirs.length === 1) return own;
  return { kind: "two", formatIds: reads.map(({ recipe }) => recipe.formatId) };
};
