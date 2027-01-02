// RF-LP-02 RF-LP-03 ADR-0067 §3: the recipes that come with the application. They enter the database at start, for the formats
// that have none there yet (rememberShipped); from then on the database's are the ones used. Their second reading is the supplier's
// old reader (ADR-0067 §6).
import type { Recipe } from "./recipe/recipeTypes";
import { erpaRecipe } from "./recipes/erpaRecipe";
import { ixnovaRecipe } from "./recipes/ixnovaRecipe";
import type { Ruling } from "./settle/causeTypes";

export interface ShippedRecipe {
  // Stable: it names the format in supplier_sheet and parser_vat (RF-LP-06), and it is its old reader's id.
  formatId: string;
  recipe: Recipe;
  // The second reading, when there is no old reader.
  second?: Recipe;
  // What nobody reads of it, said once (notNeeded).
  rulings: Ruling[];
}

export const shippedRecipes: ShippedRecipe[] = [erpaRecipe, ixnovaRecipe];
