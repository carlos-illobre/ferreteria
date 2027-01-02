// POST /api/secrets/model (ADR-0034 §1, RF-CF-16): the AI model that reads the photos. With its provider's key loaded, another model is tried with it first: refused, nothing changes
// and the answer says why. Kept with the notice to everyone with
// secrets.manage, in one transaction; one change of the key or its model at a time. The answer is the screen as it is now.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { openNotice } from "@backend/app/openNotice";
import { personName } from "@backend/app/personName";
import { aiAdapters } from "@backend/reading/aiAdapters";
import { aiChoice, aiKey } from "@backend/reading/aiInUse";
import { aiModels, aiProviderOf } from "@shared/reading/aiModels";
import type { SaveAiModel, SaveSecretAnswer, SecretRefusal } from "@shared/secrets/types";
import { secretLock } from "./secretLock";
import { secretRefusalCodes } from "./secretRefusalCodes";
import { secretsOf } from "./secretsOf";

const tested = async (c: Context<AppEnv>, { model }: SaveAiModel): Promise<SecretRefusal | null> => {
  if ((await aiChoice(c.var.db))?.model === model) return null;
  const key = await aiKey(c.var.filesDir, model);
  return key
    ? aiAdapters[aiModels[model].provider].testKey({ key, model, thinking: aiModels[model].thinking })
    : null;
};

const keep = async (c: Context<AppEnv>, { model }: SaveAiModel): Promise<void> => {
  const { db } = c.var;
  const now = c.var.clock();
  const updated_at = now.toISOString();
  const who = await personName(db, c.var.session.userId);
  await db.transaction().execute(async (trx) => {
    await trx
      .insertInto("public_setting")
      .values({ id: "photoAiModel", value: model, updated_at })
      .onConflict((conflict) => conflict.column("id").doUpdateSet({ value: model, updated_at }))
      .execute();
    await openNotice(trx, { kind: "aiModelChanged", params: { who, model }, now });
  });
};

export const saveAiModel = (c: Context<AppEnv>, sent: SaveAiModel): Promise<SaveSecretAnswer> =>
  secretLock(aiProviderOf(sent.model).key, async () => {
    const refusal = await tested(c, sent);
    if (refusal) {
      auditSummary({ rejected: secretRefusalCodes[refusal] });
      return { isSaved: false, refusal };
    }
    await keep(c, sent);
    return { isSaved: true, data: await secretsOf(c) };
  });
