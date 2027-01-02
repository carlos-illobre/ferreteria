// ADR-0067 §9, ADR-0034 §1–2: the AI that writes how a supplier's list is read: its own model and key, apart from the photos', over the
// same adapters. AI_READER=invented (the tests, the end-to-end ones, or `pnpm dev:full` when asked) answers with a scripted one.
import type { Kysely } from "kysely";
import * as v from "valibot";
import { businessDay } from "@backend/app/businessDay";
import type { StartContext } from "@backend/app/featureModules";
import { publicSetting } from "@backend/app/publicSetting";
import { readSecret, secretsDirOf, type SecretName } from "@backend/app/secretFiles";
import type { Database } from "@backend/db/schema";
import { aiCostUsdE6, mostRecipeTokens } from "@shared/reading/aiPrice";
import { recipeChoiceSchema } from "@shared/reading/aiChoiceSchemas";
import { recipeKeyOf, recipeModels, type RecipeModelId } from "@shared/reading/recipeModels";
import { secretCatalog } from "@shared/secrets/secretCatalog";
import { aiAdapters } from "./aiAdapters";
import type { Answering } from "./aiAdapter";
import { inventedWriter } from "./mocks/inventedWriter";

export interface WriterInUse {
  model: string;
  // The most an answer may cost, in millionths of a US dollar (RNF-23).
  mostUsdE6: number;
  answer: Answering;
}

// One the catalogue no longer has counts as none.
export const recipeModel = async (db: Kysely<Database>): Promise<RecipeModelId | null> => {
  const kept = { model: await publicSetting(db, "recipeAiModel") };
  const { success, output } = v.safeParse(recipeChoiceSchema, kept);
  return success ? output.model : null;
};

export const recipeKey = (filesDir: string, model: RecipeModelId): Promise<string | undefined> => {
  const file = secretCatalog[recipeKeyOf(model)].file as SecretName;
  return readSecret(secretsDirOf(filesDir), file, process.env).catch(() => undefined);
};

// null: no model chosen, or without its key.
export const writerInUse = async (run: StartContext): Promise<WriterInUse | null> => {
  if (process.env["AI_READER"] === "invented")
    return { model: "invented", mostUsdE6: 1000, answer: inventedWriter };
  const model = await recipeModel(run.db);
  if (!model) return null;
  const key = await recipeKey(run.filesDir, model);
  if (!key) return null;
  const { provider, thinking } = recipeModels[model];
  const today = businessDay(run.clock());
  return {
    model,
    mostUsdE6: aiCostUsdE6({ model, today }, mostRecipeTokens),
    answer: aiAdapters[provider].answering({ key, model, thinking, today }),
  };
};
