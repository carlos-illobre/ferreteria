// The return of «Conectar el Gmail del negocio» (CU-28, ADR-0062 §2): the code is traded on the server, and the mailbox is kept only with a verified address, the permission to send and one that
// lasts. An account that enters Ferrebress is refused: the mailbox is the business's own (RF-CR-01). What is not kept goes back to Google, unless it is the one already
// connected: giving it back would cut that too. A mailbox connected before from another account is given back.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { mailAccount, type Mailbox } from "@backend/app/mailAccount";
import { openNotice } from "@backend/app/openNotice";
import { personName } from "@backend/app/personName";
import { isMailAddress } from "@modules/mailer/server/isMailAddress";
import type { GoogleChecks, GoogleClient } from "@modules/signin/server/google";
import type { MailConnectResult } from "@shared/mail/types";
import { mailGoogle, type MailGrant } from "./mailGoogle";

export interface MailReturn {
  client: GoogleClient;
  currentUrl: URL;
  checks: GoogleChecks;
}

const entersFerrebress = async ({ var: { db } }: Context<AppEnv>, email: string): Promise<boolean> => {
  const person = await db
    .selectFrom("authorized_user")
    .select("id")
    .where("email", "=", email)
    .where("removed_at", "is", null)
    .executeTakeFirst();
  return person !== undefined;
};

type Verdict = { refused: MailConnectResult } | Mailbox;

// Verified by Google, fit for a header, and with a permission that lasts.
const mailboxOf = ({ email = "", refreshToken }: MailGrant, now: Date): Mailbox | null =>
  isMailAddress(email) && refreshToken ? { address: email, refreshToken, since: now.toISOString() } : null;

const verdictOf = async (c: Context<AppEnv>, grant: MailGrant): Promise<Verdict> => {
  const mailbox = mailboxOf(grant, c.var.clock());
  if (!mailbox) return { refused: "notConnected" };
  if (await entersFerrebress(c, mailbox.address)) return { refused: "sharedAccount" };
  return grant.canSend ? mailbox : { refused: "noSending" };
};

const keep = async (c: Context<AppEnv>, mailbox: Mailbox): Promise<MailConnectResult> => {
  const { db, filesDir, session } = c.var;
  const who = await personName(db, session.userId);
  await db.transaction().execute(async (trx) => {
    await openNotice(trx, { kind: "mailConnected", params: { who }, now: c.var.clock() });
    await mailAccount.keep(filesDir, mailbox);
  });
  return "connected";
};

// Given back to Google, unless it is of the mailbox that stays connected: that would cut it too.
const giveBack = async (
  token: string,
  { of, kept }: { of: string | undefined; kept: string | undefined },
): Promise<void> => {
  if (kept === undefined || of !== kept) await mailGoogle.revoke(token);
};

const replace = async (
  c: Context<AppEnv>,
  before: Mailbox | null,
  mailbox: Mailbox,
): Promise<MailConnectResult> => {
  const result = await keep(c, mailbox);
  if (before) await giveBack(before.refreshToken, { of: before.address, kept: mailbox.address });
  return result;
};

export const finishMailConnect = async (
  c: Context<AppEnv>,
  { client, ...back }: MailReturn,
): Promise<MailConnectResult> => {
  const grant = await mailGoogle.exchange(client, back).catch(() => undefined);
  if (!grant) return "notConnected";
  const before = await mailAccount.mailbox(c.var.filesDir);
  const verdict = await verdictOf(c, grant);
  if (!("refused" in verdict)) return replace(c, before, verdict);
  await giveBack(grant.refreshToken ?? grant.accessToken, { of: grant.email, kept: before?.address });
  return verdict.refused;
};
