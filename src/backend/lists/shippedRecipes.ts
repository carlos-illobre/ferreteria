// RF-LP-02 RF-LP-03 ADR-0067 §3: the recipes that come with the application. They enter the database at start, for the formats
// that have none there yet (rememberShipped); from then on the database's are the ones used.
import type { Recipe } from "./recipe/recipeTypes";
import { erpaRecipe } from "./recipes/erpaRecipe";
import { ixnovaRecipe } from "./recipes/ixnovaRecipe";

export interface ShippedRecipe {
  // Stable: it names the format in supplier_sheet and parser_vat (RF-LP-06).
  formatId: string;
  // The titles the list has today, the ones nobody reads too: another one is a new column (ADR-0067 §5).
  columns: string[];
  recipe: Recipe;
}

export const shippedRecipes: ShippedRecipe[] = [erpaRecipe, ixnovaRecipe];
