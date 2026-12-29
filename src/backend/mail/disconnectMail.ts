// «Desconectar» the business Gmail (CU-28, ADR-0062 §2, RF-CR-05): its permission is given back to Google and its file deleted, so nothing goes out any more. Google Drive is another
// connection, of another project: the copies do not notice. Where no Gmail is connected (a permission copied from another installation), it is only forgotten: giving it
// back would cut that one's.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { mailAccount } from "@backend/app/mailAccount";
import { openNotice } from "@backend/app/openNotice";
import { personName } from "@backend/app/personName";
import type { MailData } from "@shared/mail/types";
import { mailGoogle } from "./mailGoogle";
import { mailOf } from "./mailOf";

export const disconnectMail = async (c: Context<AppEnv>): Promise<MailData> => {
  const { db, filesDir, session } = c.var;
  const mailbox = await mailAccount.mailbox(filesDir);
  if (!mailbox) {
    auditSummary({ rejected: "mail_not_connected" });
    return mailOf(c);
  }
  if (!mailAccount.isClosed()) await mailGoogle.revoke(mailbox.refreshToken);
  await mailAccount.forget(filesDir, mailbox.refreshToken);
  const who = await personName(db, session.userId);
  await openNotice(db, { kind: "mailDisconnected", params: { who }, now: c.var.clock() });
  return mailOf(c);
};
