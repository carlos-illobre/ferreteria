// Where Ferrebress plugs in the mailer module (ADR-0062 §1, RF-CR-02): its database, its mailbox, its numbers and its environment. Every use sends with this. When
// Google says the permission is no longer good, the mailbox is forgotten, so nothing tries it again, and an anomaly says so (RF-CR-13); the copies in Google Drive are another
// connection and go on. A mail that did not go out reads «No se hizo» in Actividad.
import type { Context } from "hono";
import type { Kysely } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { MailHost } from "@modules/mailer/server/mailHost";
import { readMails, type MailsAsked } from "@modules/mailer/server/readMails";
import { sendMail, type MailOrder } from "@modules/mailer/server/sendMail";
import type { MailerTables } from "@modules/mailer/server/tables";
import type { ShownMail } from "@modules/mailer/shared/types";
import { securityLimits } from "@shared/security/securityLimits";
import { shopTime } from "@shared/shopHours/shopTime";
import type { Database } from "@backend/db/schema";
import type { AppMailUse } from "@shared/mail/mailUses";
import type { AppEnv } from "./appEnv";
import { auditSummary } from "./audit";
import { mailAccount, type ConnectedMail } from "./mailAccount";
import { mailRefusalCodes } from "./mailRefusalCodes";
import { markedUse } from "./markedUse";
import { newId } from "./newId";
import { openAnomaly } from "./openAnomaly";

// The module types only its own table; Database holds it (db/schema.ts), but Kysely's types do not narrow.
export const mailerDb = (db: Kysely<Database>): Kysely<MailerTables> => db as unknown as Kysely<MailerTables>;

const hostOf = (c: Context<AppEnv>): MailHost => ({
  db: mailerDb(c.var.db),
  fetch,
  clock: c.var.clock,
  newId,
  dayStart: (now) => shopTime.instantOf(shopTime.dayOf(now), 0),
  limits: {
    mailsPerDay: securityLimits.mailsPerDay,
    seconds: securityLimits.mailSeconds,
    attachmentBytes: securityLimits.mailAttachmentBytes,
  },
});

export const mailsOf = (c: Context<AppEnv>, asked: MailsAsked): Promise<ShownMail[]> =>
  readMails(hostOf(c), asked);

// Once per connection, by when it was made: two mails that find it cut open one anomaly.
const onCut = async (c: Context<AppEnv>, { refreshToken, since }: ConnectedMail): Promise<void> => {
  await openAnomaly(c.var.db, {
    ...{ type: "mailCut", key: since, data: {}, subject: "Gmail del negocio" },
    ...{ originId: null, userId: null, now: c.var.clock() },
  });
  await mailAccount.forget(c.var.filesDir, refreshToken);
};

export const sendAppMail = async <P>(
  c: Context<AppEnv>,
  { use, ...order }: Omit<MailOrder<P>, "askedBy" | "use"> & { use: AppMailUse<P> },
): Promise<ShownMail> => {
  const account = await mailAccount.read(c.var);
  const sender = { ...hostOf(c), account, canSend: mailAccount.canSend() };
  const answer = await sendMail(sender, {
    ...{ ...order, use: markedUse(use) },
    askedBy: c.var.session.userId,
  });
  if ("refused" in answer)
    throw new ApiError(409, mailRefusalCodes[answer.refused], "The mail was not sent.");
  const { mail } = answer;
  if (mail.state === "failed") auditSummary({ rejected: "mail_failed" });
  if (account && mail.failure === "cut") await onCut(c, account);
  return mail;
};
