// RF-LP-10, ADR-0025 §2: the titles of each format's column of codes, which keeps them as they are written.
import { parsers } from "../parsers";
import type { Recipe, Source, TextTest } from "../recipe/recipeTypes";

const plainTexts = (title: TextTest | undefined): string[] =>
  typeof title === "string" ? [title] : Array.isArray(title) ? title : [];

const titlesOf = (code: Source): string[] => {
  const column = typeof code === "string" ? code : code.column;
  return plainTexts(typeof column === "string" ? column : column?.title);
};

const inRecipe = ({ blocks }: Recipe): string[] => blocks.flatMap(({ fields }) => titlesOf(fields.code));

export const codeTitlesOf = (recipes: { recipe: Recipe; second: Recipe | null }[]): string[] => [
  ...recipes.flatMap(({ recipe, second }) => [...inRecipe(recipe), ...(second ? inRecipe(second) : [])]),
  ...parsers.map(({ codeTitle }) => codeTitle),
];
