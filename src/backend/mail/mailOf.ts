// The business Gmail as Claves de servicios shows it (CU-28, RF-CR-04, RF-CR-08, RF-CR-12): whether it is connected, which mailbox and since when, and how the last test from it
// ended; where nothing is sent, what it would have said. Never a key.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { mailAccount } from "@backend/app/mailAccount";
import { markedUse } from "@backend/app/markedUse";
import { publicSetting } from "@backend/app/publicSetting";
import { mailsOf } from "@backend/app/sendAppMail";
import type { ShownMail } from "@modules/mailer/shared/types";
import { mailStateText } from "@shared/mail/mailStateText";
import type { MailConnection, MailData } from "@shared/mail/types";
import { mailUses } from "@shared/mail/mailUses";

const { test } = mailUses;

const lastTestOf = (mail: ShownMail | undefined, now: Date): MailData["lastTest"] => {
  if (!mail) return null;
  const { state, to, subject, attachmentName } = mail;
  const preview =
    state === "notSent" ? { to, subject, attachmentName, text: markedUse(test).text(null) } : null;
  return { state, text: mailStateText(mail, now), preview };
};

const connectionOf = (hasClient: boolean, hasMailbox: boolean): MailConnection => {
  if (mailAccount.isClosed()) return "closed";
  if (!hasClient) return "noClient";
  return hasMailbox ? "connected" : "disconnected";
};

export const mailOf = async (c: Context<AppEnv>): Promise<MailData> => {
  const { db, filesDir } = c.var;
  const client = await mailAccount.client({ db, filesDir });
  const mailbox = await mailAccount.mailbox(filesDir);
  const connection = connectionOf(client !== null, mailbox !== null);
  const clientId = await publicSetting(db, "gmailClientId");
  if (connection !== "connected" || !mailbox) return { connection, clientId, mailbox: null, lastTest: null };
  const { address, since } = mailbox;
  const tests = await mailsOf(c, { useId: test.id, targetId: null });
  const last = tests.find(({ askedAt }) => askedAt >= since);
  return {
    ...{ connection, clientId, mailbox: { address, since } },
    lastTest: lastTestOf(last, c.var.clock()),
  };
};
