// RF-LP-01 ADR-0067 §1: a supplier's list read by its recipe; null: it does not fit this sheet (the format changed), or it reads
// no product.
import type { SheetBook } from "@backend/app/readBook";
import type { ParsedList } from "./parsedList";
import { RecipeError } from "./recipe/recipeError";
import type { Recipe } from "./recipe/recipeTypes";
import { runRecipe } from "./recipe/runRecipe";

export const readWithRecipe = (recipe: Recipe, book: SheetBook, fileName: string): ParsedList | null => {
  try {
    const { list } = runRecipe(recipe, book, fileName);
    return list.products.length ? list : null;
  } catch (error) {
    if (error instanceof RecipeError) return null;
    throw error;
  }
};
