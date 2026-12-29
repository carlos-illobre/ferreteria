// RF-RS-12 RF-RS-28 to RF-RS-30 ADR-0061 §4: «Emitir», all in the host's transaction: worked out again, the same that was approved, it takes the
// next number of its business and the day it is, and keeps the picture of everything with its PDF. If the PDF fails, nothing is
// issued. Its answer is the new version.
import { type Payment, paymentSchema } from "../shared/receiptSchemas";
import { checked } from "./checked";
import { type AskedReceipt, openReceipt } from "./openReceipt";
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipWrite } from "./payslipWrite";
import { bothCopies, pdfOf, sheetFor } from "./printReceipt";
import { requireFirstMonth } from "./requireFirstMonth";
import { requireSame } from "./requireSame";
import { writeReceipt } from "./writeReceipt";

// One that was voided keeps its number, so the greatest one is always there; two at once cannot take the same one (the table's key).
export const nextNumber = async ({ db }: Pick<PayslipWrite, "db">, businessId: string): Promise<number> => {
  const { last } = await db
    .selectFrom("payslip_receipt")
    .select(({ fn }) => fn.max("number").as("last"))
    .where("business_id", "=", businessId)
    .executeTakeFirstOrThrow();
  return Number(last) + 1;
};

const monthsOf = (day: string): number => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7));

// Never a false date (RF-RS-29): what is written as paid or deposited already happened, and not the year before by mistake: nobody is
// paid before the month starts, and the deposits may be some months late, not a year.
const requireDates = ({ paidOn, lastDeposit }: Payment, month: string, today: string): void => {
  const isAhead = paidOn > today || lastDeposit.on > today;
  const oldest = Math.min(monthsOf(lastDeposit.on), monthsOf(lastDeposit.month));
  if (isAhead || paidOn < `${month}-01` || monthsOf(month) - oldest >= 12) throw payslipRefusals.dayOut();
};

export const issueReceipt = async (
  write: PayslipWrite,
  { payment: given, ...asked }: AskedReceipt & { payment: unknown },
  { today }: { today: string },
): Promise<number> => {
  const payment = checked(paymentSchema, given);
  const opened = await openReceipt(write, asked, "issue");
  const { receipt } = opened;
  requireDates(payment, receipt.month, today);
  const worked = await requireSame(write, receipt);
  // Of the business they are in now: until the first one is issued they may change it.
  const { business_id: businessId } = await write.db
    .selectFrom("payslip_employee")
    .select("business_id")
    .where("id", "=", receipt.employee_id)
    .executeTakeFirstOrThrow();
  await requireFirstMonth(write.db, businessId, receipt.month);
  const number = await nextNumber(write, businessId);
  const { logo } = worked;
  const sheet = sheetFor(worked, { number, on: today, payment });
  const pdf = await pdfOf(sheet, logo, { copies: bothCopies, stamp: null, now: write.now });
  return writeReceipt(write, opened, {
    ...{ business_id: businessId, number, issued_on: today, issued_at: write.now, issued_by: write.userId },
    ...{ sheet: JSON.stringify(sheet), logo, pdf: pdf.toString("base64") },
  });
};
