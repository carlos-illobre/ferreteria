// ADR-0034 §1, RF-GE-10, RF-GE-11: the AI chosen in Claves de servicios: its model, whether its account is free or paid, and
// its key. notChosen: no model yet (or one the catalogue no longer has); noKey: chosen, without its key. Read on each
// use: a change rules from the next photo on.
import type { Kysely } from "kysely";
import * as v from "valibot";
import type { StartContext } from "@backend/app/featureModules";
import { publicSetting } from "@backend/app/publicSetting";
import { readSecret, secretsDirOf, type SecretName } from "@backend/app/secretFiles";
import type { Database } from "@backend/db/schema";
import { aiModelSchema, aiPlanSchema } from "@shared/reading/aiChoiceSchemas";
import { aiModels, type AiModelId } from "@shared/reading/aiModels";
import type { AiPlan, AiUse } from "@shared/reading/types";
import { secretCatalog } from "@shared/secrets/secretCatalog";

export interface AiChoice {
  model: AiModelId;
  plan: AiPlan;
}

const choiceSchema = v.object({ model: aiModelSchema, plan: aiPlanSchema });

export const aiChoice = async (db: Kysely<Database>): Promise<AiChoice | null> => {
  const kept = { model: await publicSetting(db, "aiModel"), plan: await publicSetting(db, "aiPlan") };
  const { success, output } = v.safeParse(choiceSchema, kept);
  return success ? output : null;
};

// A key file that cannot be read counts as none for whoever loads a photo (RNF-31); Claves de servicios does fail with it.
export const aiKey = (filesDir: string, model: AiModelId): Promise<string | undefined> => {
  const file = secretCatalog[aiModels[model].key].file as SecretName;
  return readSecret(secretsDirOf(filesDir), file, process.env).catch(() => undefined);
};

export type AiInUse = "notChosen" | "noKey" | (AiChoice & { key: string });

export const aiInUse = async ({ db, filesDir }: Pick<StartContext, "db" | "filesDir">): Promise<AiInUse> => {
  const choice = await aiChoice(db);
  if (!choice) return "notChosen";
  const key = await aiKey(filesDir, choice.model);
  return key ? { ...choice, key } : "noKey";
};

// RF-US-13: whether the photos go to a provider now, and with which kind of account.
export const aiUse = async (run: Pick<StartContext, "db" | "filesDir">): Promise<AiUse> => {
  const ai = await aiInUse(run);
  return typeof ai === "string" ? "off" : ai.plan;
};
