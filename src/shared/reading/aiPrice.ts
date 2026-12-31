// RF-GE-08 RNF-23: a model's paid price on a business day, and what a reading cost with it, in millionths of a US dollar
// (a dollar per million tokens is a millionth per token). With a free account a reading costs nothing.
import { aiModels, type AiModelId, type AiPrice } from "./aiModels";
import type { AiPlan } from "./types";

export interface AiTokens {
  input: number;
  output: number;
}

export const aiPriceOn = (model: AiModelId, day: string): AiPrice => {
  const prices: readonly [AiPrice, ...AiPrice[]] = aiModels[model].prices;
  return prices.findLast(({ since }) => since <= day) ?? prices[0];
};

export const aiCostUsdE6 = (
  { model, plan, today }: { model: AiModelId; plan: AiPlan; today: string },
  { input, output }: AiTokens,
): number => {
  if (plan === "free") return 0;
  const price = aiPriceOn(model, today);
  return Math.round(input * price.input + output * price.output);
};
