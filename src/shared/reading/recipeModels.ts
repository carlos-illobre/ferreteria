// ADR-0067 §9, ADR-0034 §1: the models that may write the recipe of a supplier's list, chosen in Claves de servicios apart from the
// photos': here a mistake costs more than a minute, and it is asked a few times per new format, never per list. The recommended one
// goes first. Prices as in aiModels, seen on 2027-01-02 in the same pages. None was tried yet with a real key.
import { aiProviders } from "./aiProviders";
import type { AiModel } from "./aiModels";
import type { SecretId } from "../secrets/secretCatalog";

export const recipeModels = {
  "claude-opus-5-6": {
    provider: "anthropic",
    name: "Claude Opus 5.6",
    prices: [{ since: "2026-12-01", input: 4, output: 20 }],
    thinking: "high",
  },
  "claude-sonnet-5-6": {
    provider: "anthropic",
    name: "Claude Sonnet 5.6",
    prices: [{ since: "2026-07-01", input: 2, output: 10 }],
    thinking: "high",
  },
  "gemini-4-neon": {
    provider: "google",
    name: "Gemini 4 Neon",
    prices: [{ since: "2026-12-01", input: 3, output: 15 }],
    thinking: "high",
  },
} as const satisfies Record<string, AiModel>;

export type RecipeModelId = keyof typeof recipeModels;

export const recipeModelIds = Object.keys(recipeModels) as RecipeModelId[];

// Its own key of that provider: the photos' one works for nothing else.
export const recipeKeyOf = (model: RecipeModelId): SecretId =>
  aiProviders[recipeModels[model].provider].recipeKey;
