// RF-GE-08 RNF-23: a model's paid price on a business day, and what a reading cost with it, in millionths of a US dollar
// (a dollar per million tokens is a millionth per token). Always the paid price: nothing tells the app whether the account is
// free, so what is counted is an estimate, never less than what is spent (ADR-0034 §6).
import { aiModels, type AiModelId, type AiPrice } from "./aiModels";
import { recipeModels, type RecipeModelId } from "./recipeModels";

export interface AiTokens {
  input: number;
  output: number;
}

// ADR-0034 §6: the most a reading may use. In, an upper guess: a photo of 1600 px is up to some 5000 tokens, and the rules and the
// schema some 2000 more. Out, what is asked for at most: a long notebook page is some thousands; past them the answer comes
// cut, which is no document.
export const mostTokens: AiTokens = { input: 8000, output: 8192 };

// ADR-0067 §9: the most one answer about a list may use: the sheet's sample with the guide, and a long recipe with what it thinks.
export const mostRecipeTokens: AiTokens = { input: 90_000, output: 32_000 };

export type AnyModelId = AiModelId | RecipeModelId;
// The same model costs the same whatever it is for.
const everyModel = { ...recipeModels, ...aiModels };

export const aiPriceOn = (model: AnyModelId, day: string): AiPrice => {
  const prices: readonly [AiPrice, ...AiPrice[]] = everyModel[model].prices;
  return prices.findLast(({ since }) => since <= day) ?? prices[0];
};

export const aiCostUsdE6 = (
  { model, today }: { model: AnyModelId; today: string },
  { input, output }: AiTokens,
): number => {
  const price = aiPriceOn(model, today);
  return Math.round(input * price.input + output * price.output);
};
