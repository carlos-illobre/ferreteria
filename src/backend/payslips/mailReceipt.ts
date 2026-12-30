// Sending an issued receipt (RF-RS-36, RF-RS-38, RF-RS-67 to RF-RS-69; ADR-0062 §3, ADR-0063): to the employee's address, only if it is still the one on the screen, with a new
// link that only a phone of theirs opens. The one before stops with it, unless this one did not go out.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { businessDay } from "@backend/app/businessDay";
import { newId } from "@backend/app/newId";
import { sendAppMail } from "@backend/app/sendAppMail";
import type { ShownMail } from "@modules/mailer/shared/types";
import { dropLink } from "@modules/payslip/server/dropLink";
import { makeLink, type NewLink } from "@modules/payslip/server/makeLink";
import { payslipRefusals } from "@modules/payslip/server/payslipRefusals";
import { readEmployees } from "@modules/payslip/server/readPeople";
import { readPhones } from "@modules/payslip/server/readPhones";
import { receiptToSend, type ReceiptToSend } from "@modules/payslip/server/receiptToSend";
import { monthName } from "@modules/payslip/shared/monthName";
import { hashToken } from "@modules/signin/server/hashToken";
import { mailUses } from "@shared/mail/mailUses";
import type { MailReceipt } from "@shared/payslips/types";
import { payslipDb, payslipWrite } from "./payslipWrite";
import { receiptMailParams } from "./receiptMailParams";
import { receiptTokens } from "./receiptTokens";

const { paramsOf, expiryOf, linkOf } = receiptMailParams;

// Of whom, only by their number (RF-RS-48).
const targetsOf = (id: string, { employeeId, month, number }: ReceiptToSend) => [
  { kind: "employee", id: employeeId, name: null },
  { kind: "payslipMonth", id: month, name: `${monthName(month)} de ${month.slice(0, 4)}` },
  { kind: "payslipNumber", id, name: `N.º ${number}` },
];

type Order = Omit<MailReceipt, "to"> & { to: string };

// All in one transaction: nobody changes the address, the CUIL nor the phones between looking and writing the link.
const prepare = (c: Context<AppEnv>, { to, ...asked }: Order, link: Omit<NewLink, "receipt_id">) =>
  payslipWrite(c, async (write) => {
    const receipt = await receiptToSend(write, asked);
    auditSummary({ targets: targetsOf(asked.id, receipt) });
    const employees = await readEmployees(write.db);
    if (employees.find(({ id }) => id === receipt.employeeId)?.email !== to) throw payslipRefusals.changed();
    if ((await readPhones(write.db, receipt.employeeId)).length === 0) throw payslipRefusals.noPhone();
    await makeLink(write, { ...link, receipt_id: asked.id });
    return receipt;
  });

// Its mail surely did not go out, or another of the same receipt is on its way: nobody has this link, and the one before is good again.
const isUnsent = ({ state }: ShownMail): boolean => state === "failed" || state === "sending";

// Google already has it: a failure here would have it sent twice. Unwritten, the mail shows without how its link is.
const noteMail = async (c: Context<AppEnv>, linkId: string, mailId: string): Promise<void> => {
  const noting = payslipDb(c).updateTable("payslip_link").set({ mail_id: mailId }).where("id", "=", linkId);
  await noting.execute().catch((error: unknown) => {
    console.error("The mail of a link was not written:", error);
  });
};

export const mailReceipt = async (
  c: Context<AppEnv>,
  { to, ...asked }: Order,
): Promise<{ id: string; state: ShownMail["state"] }> => {
  const [token, id, expires] = [receiptTokens.make(), newId(c.var.clock()), expiryOf(c.var.clock())];
  const link = { id, token_hash: hashToken(token), expires_at: expires.toISOString() };
  const receipt = await prepare(c, { to, ...asked }, link);
  const drop = (): Promise<void> => payslipWrite(c, (write) => dropLink(write, id));
  const params = paramsOf(receipt, { link: linkOf(c, token), until: businessDay(expires) });
  const mail = await sendAppMail(c, { use: mailUses.payslip, params, to, targetId: asked.id }).catch(
    async (error: unknown) => {
      await drop();
      throw error;
    },
  );
  await (isUnsent(mail) ? drop() : noteMail(c, id, mail.id));
  return { id: asked.id, state: mail.state };
};
