// CU-26 RF-RS-11 RF-RS-13 RF-RS-30 RF-RS-31: «Hacer los de diciembre»: a draft, already worked out, for everyone who works that month and has none;
// after voiding one, the next says which it takes the place of, and starts with its news. Its answer is the ids of the new ones.
import * as v from "valibot";
import { monthSchema } from "../shared/amountSchemas";
import type { Month, MonthNews } from "../shared/monthTypes";
import { checked } from "./checked";
import type { StoredReceipt } from "./openReceipt";
import { placedAmounts } from "../shared/writtenFor";
import { readRecord } from "./readRecord";
import { writtenMonth } from "./writtenMonth";
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipWrite } from "./payslipWrite";
import { type Waiting, waitingIn } from "./waitingIn";
import { seenOf, workReceipt } from "./workReceipt";

const askedSchema = v.strictObject({
  month: monthSchema,
  // Only of this one: another in place of the voided.
  employeeId: v.optional(v.string()),
});

export interface Making {
  // The host's day: a month that has not started has no receipts.
  today: string;
  newId: () => string;
}

const noNews: MonthNews = {
  ...{
    absences: 0,
    extraMinutes50: 0,
    extraMinutes100: 0,
    minutesAboveDay: 0,
    holidays: 0,
    holidaysOff: 0,
    vacationDays: 0,
  },
};
const blank = {
  ...{
    approved_at: null,
    approved_by: null,
    number: null,
    issued_on: null,
    issued_at: null,
    issued_by: null,
  },
  ...{ sheet: null, logo: null, pdf: null, signed_on: null },
  ...{ voided_at: null, voided_by: null, void_reason: null, voided_pdf: null },
};

// What happened in the month is still what it was: only what was wrong has to be put right. What was corrected by hand is not carried
// over: the accountant looks at it again (RF-RS-31). Nor an amount whose line the month no longer has.
const voidedOf = async (
  { db }: PayslipWrite,
  { id: employeeId, business_id: businessId }: Waiting,
  month: Month,
): Promise<Pick<StoredReceipt, "replaces_id" | "news" | "amounts">> => {
  const voided = await db
    .selectFrom("payslip_receipt")
    .select(["id", "business_id", "news", "amounts", "corrections"])
    .where("employee_id", "=", employeeId)
    .where("month", "=", month)
    .where("status", "=", "voided")
    .orderBy("voided_at", "desc")
    .orderBy("number", "desc")
    .executeTakeFirst();
  if (!voided) return { replaces_id: null, news: JSON.stringify(noNews), amounts: "{}" };
  const written = { month, ...writtenMonth(voided) };
  const { writtenFor, taxFor } = written;
  const amounts = placedAmounts(await readRecord(db, employeeId), written);
  return {
    // Of another business, it is not the one before of this one: its number is that one's.
    ...{ replaces_id: voided.business_id === businessId ? voided.id : null, news: voided.news },
    amounts: JSON.stringify({ ...amounts, writtenFor, taxFor }),
  };
};

const makeOne = async (
  write: PayslipWrite,
  person: Waiting,
  { month, id }: { month: Month; id: string },
): Promise<string> => {
  const { db, now, userId } = write;
  const start = await voidedOf(write, person, month);
  const written = { ...start, employee_id: person.id, month, corrections: "{}" };
  const worked = await workReceipt(db, written);
  await db
    .insertInto("payslip_receipt")
    .values({
      ...{ ...blank, ...written, id, business_id: person.business_id, kind: "monthly", status: "draft" },
      ...{ worked: seenOf(worked), version: 1, updated_at: now, updated_by: userId },
    })
    .execute();
  return id;
};

export const makeReceipts = async (
  write: PayslipWrite,
  asked: unknown,
  { today, newId }: Making,
): Promise<string[]> => {
  const { month, employeeId } = checked(askedSchema, asked);
  if (month > today.slice(0, 7)) throw payslipRefusals.monthOut();
  const waiting = await waitingIn(write.db, month);
  const ids: string[] = [];
  for (const person of waiting.filter(({ id }) => id === (employeeId ?? id)))
    ids.push(await makeOne(write, person, { month, id: newId() }));
  return ids;
};
