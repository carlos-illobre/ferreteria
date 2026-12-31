// Tests only (CU-26, CU-28): an issued receipt in an installation with the business Gmail connected, and an invented Google. The caller takes off the stubs.
import { vi } from "vitest";
import { mailAccount } from "@backend/app/mailAccount";
import { onServerAs } from "@backend/app/onServerAs";
import { secretsDirOf, writeSecret } from "@backend/app/secretFiles";
import {
  fakeGmail,
  type FakeGmail,
  type GmailAnswers,
  madeUpAccount,
} from "@modules/mailer/server/mailerFixtures";
import type { SoftAuthenticator } from "@modules/signin/server/softAuthenticator";
import type { ReceiptData } from "@shared/payslips/types";
import { anEmployee, type Payroll, postTo, readFrom, settledApp } from "./payslipsFixtures";
import { linkedPhone } from "./receiptPageFixtures";

export const mailTo = anEmployee.email;
const payment = { paidOn: "2026-12-11", lastDeposit: { on: "2026-12-10", month: "2026-11" } };

export interface Mailing extends Payroll {
  id: string;
  gmail: FakeGmail;
  // The employee's, linked before there was a mailbox: nothing was sent of it.
  phone: SoftAuthenticator;
  read: () => Promise<ReceiptData>;
  send: (changes?: object) => Promise<Response>;
}

const connect = async ({ app }: Payroll): Promise<void> => {
  const { address, refreshToken, client } = madeUpAccount;
  await app.db
    .insertInto("public_setting")
    .values({ id: "gmailClientId", value: client.id, updated_at: "2026-12-16T15:00:00.000Z" })
    .execute();
  await writeSecret(secretsDirOf(app.filesDir), "mail-client-secret", client.secret);
  await mailAccount.keep(app.filesDir, { address, refreshToken, since: "2026-12-16T15:00:00.000Z" });
};

const issue = async (payroll: Payroll): Promise<string> => {
  const made = await postTo(payroll, "receipts/make", { month: "2026-12" });
  const [id] = ((await made.json()) as { ids: [string] }).ids;
  // December waits for its yearly bonus (RF-RS-15).
  await postTo(payroll, "receipt/amounts", { id, seen: 1, amounts: { bonus: 0 } });
  await postTo(payroll, "receipt/review", { id, seen: 2 });
  await postTo(payroll, "receipt/approve", { id, seen: 3 });
  await postTo(payroll, "receipt/issue", { id, seen: 4, payment });
  return id;
};

export const issuedToMail = async (
  answers: GmailAnswers = {},
  environment = "produccion",
): Promise<Mailing> => {
  onServerAs(environment);
  const gmail = fakeGmail(answers);
  vi.stubGlobal("fetch", gmail.fetch);
  const payroll = await settledApp();
  const id = await issue(payroll);
  const phone = await linkedPhone(payroll);
  await connect(payroll);
  return {
    ...{ ...payroll, id, gmail, phone },
    read: async () => (await readFrom(payroll, `receipt/${id}`)) as ReceiptData,
    send: (changes = {}) => postTo(payroll, "receipt/mail", { id, seen: 5, to: mailTo, ...changes }),
  };
};
