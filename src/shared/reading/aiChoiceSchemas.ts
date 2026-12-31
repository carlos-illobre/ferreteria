// ADR-0034 §1 and §7: what is kept of the AI chosen: one of the catalogue's models, and whether its account is free or paid.
import * as v from "valibot";
import { aiModelIds } from "./aiModels";
import type { AiPlan } from "./types";

export const aiModelSchema = v.picklist(aiModelIds);

export const aiPlanSchema = v.picklist(["free", "paid"] satisfies AiPlan[]);
