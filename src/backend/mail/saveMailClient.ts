// POST /api/mail/client (ADR-0062 §2, ADR-0049 §3): the id and the secret of the Gmail's own Google project, loaded or replaced together once Google takes them, with the notice to everyone with
// secrets.manage. All or nothing: the id and the notice commit once the secret is written, and if anything fails the secret goes back to the one there was. Not while a mailbox is
// connected: its permission is only good with the keys it was given with.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { mailAccount } from "@backend/app/mailAccount";
import { openNotice } from "@backend/app/openNotice";
import { personName } from "@backend/app/personName";
import { deleteSecret, readSecret, secretsDirOf, writeSecret } from "@backend/app/secretFiles";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { SaveMailClient, SaveMailClientAnswer } from "@shared/mail/types";
import { mailCallbackOf, requireOpenMail } from "./mailConnect";
import { mailGoogle } from "./mailGoogle";
import { mailOf } from "./mailOf";

const putSecret = (dir: string, secret: string | undefined): Promise<void> =>
  secret === undefined
    ? deleteSecret(dir, "mail-client-secret")
    : writeSecret(dir, "mail-client-secret", secret);

const keep = async (c: Context<AppEnv>, { id, secret }: SaveMailClient): Promise<void> => {
  const { db, filesDir, session } = c.var;
  const dir = secretsDirOf(filesDir);
  const now = c.var.clock();
  const updated = { value: id, updated_at: now.toISOString() };
  const who = await personName(db, session.userId);
  const before = await readSecret(dir, "mail-client-secret", {});
  try {
    await db.transaction().execute(async (trx) => {
      await trx
        .insertInto("public_setting")
        .values({ id: "gmailClientId", ...updated })
        .onConflict((conflict) => conflict.column("id").doUpdateSet(updated))
        .execute();
      await openNotice(trx, { kind: "mailClientSaved", params: { who }, now });
      await putSecret(dir, secret);
    });
  } catch (error) {
    await putSecret(dir, before);
    throw error;
  }
};

const codes = { rejected: "secret_rejected", unreachable: "secret_unreachable" } as const;

export const saveMailClient = async (
  c: Context<AppEnv>,
  sent: SaveMailClient,
): Promise<SaveMailClientAnswer> => {
  requireOpenMail();
  if (await mailAccount.read(c.var))
    throw new ApiError(409, "mail_connected", "The keys do not change while the mailbox is connected.");
  const refusal = await mailGoogle.testClient(sent, mailCallbackOf(c));
  if (refusal) {
    auditSummary({ rejected: codes[refusal] });
    return { isSaved: false, refusal };
  }
  await keep(c, sent);
  return { isSaved: true, data: await mailOf(c) };
};
