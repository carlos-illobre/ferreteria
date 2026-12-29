// CU-26 RF-RS-11 RF-RS-13 RF-RS-30 RF-RS-31: «Hacer los de diciembre»: a draft, already worked out, for everyone who works that month and has none;
// after voiding one, the next says which it takes the place of, and starts with its news. Its answer is the ids of the new ones.
import * as v from "valibot";
import { monthSchema } from "../shared/amountSchemas";
import type { Month, MonthNews } from "../shared/monthTypes";
import { checked } from "./checked";
import { employedIn } from "./employedIn";
import type { StoredReceipt } from "./openReceipt";
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipWrite } from "./payslipWrite";
import { isMonthOf } from "./requireFirstMonth";
import { workReceipt } from "./workReceipt";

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
  ...{ absences: 0, extraMinutes50: 0, extraMinutes100: 0, minutesAboveDay: 0, holidays: 0, holidaysOff: 0 },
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

type Person = Awaited<ReturnType<typeof employedIn>>[number];

// Who has none that counts, in a business that makes them here since that month or before.
const waitingIn = async ({ db }: PayslipWrite, month: Month): Promise<Person[]> => {
  const businesses = await db.selectFrom("payslip_business").select(["id", "first_month"]).execute();
  const open = new Set(businesses.filter((one) => isMonthOf(one.first_month, month)).map(({ id }) => id));
  const current = db.selectFrom("payslip_receipt").select("employee_id").where("month", "=", month);
  const made = new Set(
    (await current.where("status", "!=", "voided").execute()).map((one) => one.employee_id),
  );
  return (await employedIn(db, month)).filter((one) => open.has(one.business_id) && !made.has(one.id));
};

// What happened in the month is still what it was: only what was wrong has to be put right. What was corrected by hand is not carried
// over: the accountant looks at it again (RF-RS-31).
const voidedOf = async (
  { db }: PayslipWrite,
  employeeId: string,
  month: Month,
): Promise<Pick<StoredReceipt, "replaces_id" | "news" | "amounts">> => {
  const voided = await db
    .selectFrom("payslip_receipt")
    .select(["id", "news", "amounts"])
    .where("employee_id", "=", employeeId)
    .where("month", "=", month)
    .where("status", "=", "voided")
    .orderBy("voided_at", "desc")
    .orderBy("number", "desc")
    .executeTakeFirst();
  return voided
    ? { replaces_id: voided.id, news: voided.news, amounts: voided.amounts }
    : { replaces_id: null, news: JSON.stringify(noNews), amounts: "{}" };
};

const makeOne = async (
  write: PayslipWrite,
  person: Person,
  { month, id }: { month: Month; id: string },
): Promise<string> => {
  const { db, now, userId } = write;
  const start = await voidedOf(write, person.id, month);
  const written = { ...start, employee_id: person.id, month, corrections: "{}" };
  const { lines } = await workReceipt(db, written);
  await db
    .insertInto("payslip_receipt")
    .values({
      ...{ ...blank, ...written, id, business_id: person.business_id, kind: "monthly", status: "draft" },
      ...{ worked: lines && JSON.stringify(lines), version: 1, updated_at: now, updated_by: userId },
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
  const waiting = await waitingIn(write, month);
  const ids: string[] = [];
  for (const person of waiting.filter(({ id }) => id === (employeeId ?? id)))
    ids.push(await makeOne(write, person, { month, id: newId() }));
  return ids;
};
