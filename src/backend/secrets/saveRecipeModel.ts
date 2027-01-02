// POST /api/secrets/recipeModel (ADR-0067 §9, RF-CF-16): the AI model that writes how the suppliers' lists are read. As the photos'
// one (saveAiModel): with its key loaded, another model is tried with it first; kept with its notice to everyone with secrets.manage.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { openNotice } from "@backend/app/openNotice";
import { personName } from "@backend/app/personName";
import { aiAdapters } from "@backend/reading/aiAdapters";
import { recipeKey, recipeModel } from "@backend/reading/writerInUse";
import { recipeKeyOf, recipeModels } from "@shared/reading/recipeModels";
import type { SaveRecipeModel, SaveSecretAnswer, SecretRefusal } from "@shared/secrets/types";
import { secretLock } from "./secretLock";
import { secretRefusalCodes } from "./secretRefusalCodes";
import { secretsOf } from "./secretsOf";

const tested = async (c: Context<AppEnv>, { model }: SaveRecipeModel): Promise<SecretRefusal | null> => {
  if ((await recipeModel(c.var.db)) === model) return null;
  const key = await recipeKey(c.var.filesDir, model);
  const { provider, thinking } = recipeModels[model];
  return key ? aiAdapters[provider].testKey({ key, model, thinking }) : null;
};

const keep = async (c: Context<AppEnv>, { model }: SaveRecipeModel): Promise<void> => {
  const { db } = c.var;
  const now = c.var.clock();
  const updated_at = now.toISOString();
  const who = await personName(db, c.var.session.userId);
  await db.transaction().execute(async (trx) => {
    await trx
      .insertInto("public_setting")
      .values({ id: "recipeAiModel", value: model, updated_at })
      .onConflict((conflict) => conflict.column("id").doUpdateSet({ value: model, updated_at }))
      .execute();
    await openNotice(trx, { kind: "recipeModelChanged", params: { who, model }, now });
  });
};

export const saveRecipeModel = (c: Context<AppEnv>, sent: SaveRecipeModel): Promise<SaveSecretAnswer> =>
  secretLock(recipeKeyOf(sent.model), async () => {
    const refusal = await tested(c, sent);
    if (refusal) {
      auditSummary({ rejected: secretRefusalCodes[refusal] });
      return { isSaved: false, refusal };
    }
    await keep(c, sent);
    return { isSaved: true, data: await secretsOf(c) };
  });
