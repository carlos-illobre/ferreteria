// ADR-0034 §1 and §7: what is kept of the AI chosen: one of the catalogue's models, and whether its account is free or paid; free,
// only with a provider that has free accounts.
import * as v from "valibot";
import { aiModelIds, aiProviderOf } from "./aiModels";
import type { AiPlan } from "./types";

export const aiModelSchema = v.picklist(aiModelIds);

export const aiPlanSchema = v.picklist(["free", "paid"] satisfies AiPlan[]);

export const aiChoiceSchema = v.pipe(
  v.object({ model: aiModelSchema, plan: aiPlanSchema }),
  v.check(({ model, plan }) => plan === "paid" || aiProviderOf(model).free !== null),
);
