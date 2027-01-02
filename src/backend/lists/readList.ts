// RF-LP-10, ADR-0025 §2: a supplier's file as plain cells, with the titles of each format's column of codes, that keeps them as
// they are written.
import { readBook, type SheetBook } from "@backend/app/readBook";
import type { SheetFileKind } from "@backend/app/sheetApart";
import { sheetLimits } from "@backend/app/sheetLimits";
import { parsers } from "./parsers";
import type { Source, TextTest } from "./recipe/recipeTypes";
import type { StoredRecipe } from "./recipeStore";

const plainTexts = (title: TextTest | undefined): string[] =>
  typeof title === "string" ? [title] : Array.isArray(title) ? title : [];

const titlesOf = (code: Source): string[] => {
  const column = typeof code === "string" ? code : code.column;
  return plainTexts(typeof column === "string" ? column : column?.title);
};

export const readList = (
  bytes: Uint8Array,
  kind: SheetFileKind,
  recipes: StoredRecipe[],
): Promise<SheetBook> => {
  const ofRecipes = recipes.flatMap(({ recipe }) =>
    recipe.blocks.flatMap(({ fields }) => titlesOf(fields.code)),
  );
  const codeTitles = [...ofRecipes, ...parsers.map(({ codeTitle }) => codeTitle)];
  return readBook(bytes, kind, { ...sheetLimits, codeTitles });
};
