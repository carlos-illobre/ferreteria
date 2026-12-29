// «Probar» (CU-28, RF-CR-04): a fixed text from the business Gmail to itself, so it shows whether it sends without writing to anybody. The answer is the row as it is now.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { mailAccount } from "@backend/app/mailAccount";
import { sendAppMail } from "@backend/app/sendAppMail";
import { ApiError } from "@modules/request-guard/server/apiError";
import { mailUses } from "@shared/mail/mailUses";
import type { MailData } from "@shared/mail/types";
import { requireOpenMail } from "./mailConnect";
import { mailOf } from "./mailOf";

export const testMail = async (c: Context<AppEnv>): Promise<MailData> => {
  requireOpenMail();
  const mailbox = await mailAccount.mailbox(c.var.filesDir);
  if (!mailbox) throw new ApiError(409, "mail_not_connected", "No mailbox is connected.");
  await sendAppMail(c, { use: mailUses.test, params: null, to: mailbox.address, targetId: null });
  return mailOf(c);
};
