// POST /api/secrets/model (ADR-0034 §1 and §7, RF-CF-16): the AI model that reads the photos and whether its account is free or
// paid, which the key does not say. With its provider's key loaded, another model is tried with it first: refused, nothing changes
// and the answer says why; the kind of account alone needs no trial. Kept with the notice to everyone with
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
  return key ? aiAdapters[aiModels[model].provider].testKey({ key, model }) : null;
};

const keep = async (c: Context<AppEnv>, { model, plan }: SaveAiModel): Promise<void> => {
  const { db } = c.var;
  const now = c.var.clock();
  const updated_at = now.toISOString();
  const who = await personName(db, c.var.session.userId);
  await db.transaction().execute(async (trx) => {
    for (const [id, value] of [["photoAiModel", model] as const, ["photoAiPlan", plan] as const])
      await trx
        .insertInto("public_setting")
        .values({ id, value, updated_at })
        .onConflict((conflict) => conflict.column("id").doUpdateSet({ value, updated_at }))
        .execute();
    await openNotice(trx, { kind: "aiModelChanged", params: { who, model, plan }, now });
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
