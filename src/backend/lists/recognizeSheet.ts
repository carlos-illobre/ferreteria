// CU-04 step 2 and alternative flows, RF-LP-02, RF-LP-03, ADR-0067 §4: whose list a sheet is: the recipe whose tables it has. Two
// suppliers may write the same titles: then it is the one whose products in force it has.
import type { Kysely } from "kysely";
import type { SheetBook } from "@backend/app/readBook";
import type { Database } from "@backend/db/schema";
import { importRules } from "./importRules";
import { keptCodes, listInForce } from "./listInForce";
import { readWithRecipe } from "./readWithRecipe";
import { isOfFormat } from "./recipe/tableColumns";
import type { StoredRecipe } from "./recipeStore";

export type Recognized =
  { kind: "one"; recipe: StoredRecipe } | { kind: "none" } | { kind: "two"; formatIds: string[] };

const hasItsProducts = async (
  db: Kysely<Database>,
  { recipe }: StoredRecipe,
  { book, fileName }: { book: SheetBook; fileName: string },
): Promise<boolean> => {
  const list = readWithRecipe(recipe, book, fileName);
  const inForce = await listInForce(db, recipe.supplier);
  if (!list || !inForce?.prices.size) return false;
  return keptCodes(inForce, list) >= inForce.prices.size * importRules.keptShare;
};

const byProducts = async (
  db: Kysely<Database>,
  found: StoredRecipe[],
  sheet: { book: SheetBook; fileName: string },
): Promise<Recognized> => {
  const theirs: StoredRecipe[] = [];
  for (const recipe of found) if (await hasItsProducts(db, recipe, sheet)) theirs.push(recipe);
  const [recipe, another] = theirs;
  if (recipe && !another) return { kind: "one", recipe };
  return { kind: "two", formatIds: found.map(({ formatId }) => formatId) };
};

export const recognizeSheet = async (
  db: Kysely<Database>,
  recipes: StoredRecipe[],
  sheet: { book: SheetBook; fileName: string },
): Promise<Recognized> => {
  const found = recipes.filter(({ recipe }) => isOfFormat(recipe, sheet.book));
  const [first, second] = found;
  if (!first) return { kind: "none" };
  return second ? byProducts(db, found, sheet) : { kind: "one", recipe: first };
};
