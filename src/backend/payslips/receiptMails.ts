// An issued receipt and the mail (CU-26, RF-RS-36 to RF-RS-40, RF-RS-42, RF-RS-43; ADR-0061 §5, ADR-0062 §3): what it would say and to whom, each time it was sent, and sending it: to the
// employee's address, only if it is still the one on the screen, closed with their DNI.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { mailAccount } from "@backend/app/mailAccount";
import { markedUse } from "@backend/app/markedUse";
import { mailsOf, sendAppMail } from "@backend/app/sendAppMail";
import { attachmentFileName } from "@modules/mailer/server/buildMessage";
import type { ShownMail } from "@modules/mailer/shared/types";
import { lockedReceipt, type LockedReceipt } from "@modules/payslip/server/lockedReceipt";
import { payslipRefusals } from "@modules/payslip/server/payslipRefusals";
import type { PayslipSheet } from "@modules/payslip/server/payslipSheet";
import { readEmployees } from "@modules/payslip/server/readPeople";
import { monthName } from "@modules/payslip/shared/monthName";
import { mailUses } from "@shared/mail/mailUses";
import type { MailReceipt, ReceiptMail, ReceiptsData } from "@shared/payslips/types";
import { payslipDb, payslipWrite } from "./payslipWrite";

const { payslip: use } = mailUses;

const attachmentOf = (month: string) =>
  ({ name: `Recibo de sueldo ${month.slice(5, 7)}-${month.slice(0, 4)}`, type: "application/pdf" }) as const;

const paramsOf = (month: string, { business }: PayslipSheet): { month: string; business: string } => ({
  month,
  business: business.tradeName ?? business.legalName,
});

const addressOf = async (c: Context<AppEnv>, employeeId: string): Promise<string | null> => {
  const employees = await readEmployees(payslipDb(c));
  return employees.find(({ id }) => id === employeeId)?.email ?? null;
};

export const receiptMailOf = async (c: Context<AppEnv>, id: string): Promise<ReceiptMail | null> => {
  const receipt = await payslipDb(c)
    .selectFrom("payslip_receipt")
    .select(["employee_id", "month", "sheet"])
    .where("id", "=", id)
    .executeTakeFirst();
  if (!receipt?.sheet) return null;
  const marked = markedUse(use);
  const params = paramsOf(receipt.month, JSON.parse(receipt.sheet) as PayslipSheet);
  return {
    to: await addressOf(c, receipt.employee_id),
    isReady: await mailAccount.isReady(c.var),
    ...{ subject: marked.subject(params), text: marked.text(params) },
    attachmentName: attachmentFileName(attachmentOf(receipt.month)),
    sent: await mailsOf(c, { useId: use.id, targetId: id }),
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

// Of whom, only by their number (RF-RS-48).
const targetsOf = (id: string, { employeeId, month, number }: LockedReceipt) => [
  { kind: "employee", id: employeeId, name: null },
  { kind: "payslipMonth", id: month, name: `${monthName(month)} de ${month.slice(0, 4)}` },
  { kind: "payslipNumber", id, name: `N.º ${number}` },
];

export const mailReceipt = async (
  c: Context<AppEnv>,
  { to, ...asked }: MailReceipt,
): Promise<{ id: string; state: ShownMail["state"] }> => {
  const locked = await payslipWrite(c, (write) => lockedReceipt(write, asked));
  auditSummary({ targets: targetsOf(asked.id, locked) });
  if ((await addressOf(c, locked.employeeId)) !== to) throw payslipRefusals.changed();
  const { state } = await sendAppMail(c, {
    ...{ use, params: paramsOf(locked.month, locked.sheet), to, targetId: asked.id },
    attachment: { ...attachmentOf(locked.month), bytes: locked.pdf },
  });
  return { id: asked.id, state };
};
