// ADR-0034 §1: what is kept of the AI chosen: one of the catalogue's models.
import * as v from "valibot";
import { aiModelIds } from "./aiModels";
import { recipeModelIds } from "./recipeModels";

export const aiModelSchema = v.picklist(aiModelIds);

export const aiChoiceSchema = v.object({ model: aiModelSchema });

// ADR-0067 §9: the one that writes the recipes.
export const recipeModelSchema = v.picklist(recipeModelIds);

export const recipeChoiceSchema = v.object({ model: recipeModelSchema });
