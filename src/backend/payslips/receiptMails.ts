// The mails of an issued receipt (CU-26, RF-RS-38, RF-RS-40, RF-RS-43; ADR-0062 §3, ADR-0063): what one would say and to whom, and each time it was sent, with how its link is.
// The link itself is shown to nobody here.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import { mailAccount } from "@backend/app/mailAccount";
import { markedUse } from "@backend/app/markedUse";
import { mailsOf } from "@backend/app/sendAppMail";
import type { ShownMail } from "@modules/mailer/shared/types";
import type { PayslipSheet } from "@modules/payslip/server/payslipSheet";
import { readLinks } from "@modules/payslip/server/readLinks";
import { readEmployees } from "@modules/payslip/server/readPeople";
import { readPhones } from "@modules/payslip/server/readPhones";
import { mailUses } from "@shared/mail/mailUses";
import type { ReceiptMail, ReceiptsData, SentReceipt } from "@shared/payslips/types";
import { payslipDb } from "./payslipWrite";
import { receiptMailParams } from "./receiptMailParams";

const { paramsOf, expiryOf, linkOf } = receiptMailParams;
const { payslip: use } = mailUses;

const addressOf = async (c: Context<AppEnv>, employeeId: string): Promise<string | null> => {
  const employees = await readEmployees(payslipDb(c));
  return employees.find(({ id }) => id === employeeId)?.email ?? null;
};

const sentOf = async (c: Context<AppEnv>, id: string): Promise<SentReceipt[]> => {
  const links = await readLinks(payslipDb(c), id, { now: c.var.clock().toISOString() });
  const byMail = new Map(links.map(({ mailId, ...link }) => [mailId, link]));
  const mails = await mailsOf(c, { useId: use.id, targetId: id });
  return mails.map((mail) => ({ ...mail, link: byMail.get(mail.id) ?? null }));
};

export const receiptMailOf = async (c: Context<AppEnv>, id: string): Promise<ReceiptMail | null> => {
  const receipt = await payslipDb(c)
    .selectFrom("payslip_receipt")
    .select(["employee_id", "month", "sheet"])
    .where("id", "=", id)
    .executeTakeFirst();
  if (!receipt?.sheet) return null;
  const marked = markedUse(use);
  const read = { month: receipt.month, sheet: JSON.parse(receipt.sheet) as PayslipSheet };
  const shown = { link: linkOf(c, "…"), until: businessDay(expiryOf(c.var.clock())) };
  const params = paramsOf(read, shown);
  return {
    to: await addressOf(c, receipt.employee_id),
    isReady: await mailAccount.isReady(c.var),
    hasPhone: (await readPhones(payslipDb(c), receipt.employee_id)).length > 0,
    ...{ subject: marked.subject(params), text: marked.text(params) },
    sent: await sentOf(c, id),
  };
};

type LastMail = NonNullable<ReceiptsData["receipts"][number]["mail"]>;

// What the list says of a receipt sent more than once: that it went out; if not, that it may have; only then, that it did not.
const isGone = ({ state }: ShownMail): boolean => state === "sent";
const mayBeGone = ({ state }: ShownMail): boolean => state === "unknown" || state === "sending";

// Of each receipt, the last of the ones that say the most.
export const lastMails = async (c: Context<AppEnv>): Promise<Map<string, LastMail>> => {
  const mails = await mailsOf(c, { useId: use.id });
  const oldestFirst = mails.toReversed();
  const inOrder = [
    ...oldestFirst.filter((mail) => !isGone(mail) && !mayBeGone(mail)),
    ...oldestFirst.filter(mayBeGone),
    ...oldestFirst.filter(isGone),
  ];
  return new Map(inOrder.map(({ targetId, state, askedAt }) => [String(targetId), { state, askedAt }]));
};
