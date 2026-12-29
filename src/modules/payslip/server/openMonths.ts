// RF-RS-12 RF-RS-30 RF-RS-63: since which month what is filled in may change. Of an employee their receipts count; of a business, those of all who work
// in it; of the agreement, everybody's. The voided ones do not: they keep their own picture, and the one that takes their place may
// need other data.
import type { Kysely } from "kysely";
import type { Month } from "../shared/monthTypes";
import { agreementId } from "../shared/agreementId";
import type { PayslipTables } from "./tables";

export const monthAfter = (month: Month): Month => {
  const [year, at] = [Number(month.slice(0, 4)), Number(month.slice(5))];
  return at === 12 ? `${year + 1}-01` : `${year}-${String(at + 1).padStart(2, "0")}`;
};

// The month after the last one issued of anyone it reaches; null when none is.
export const openFromOf = async (db: Kysely<PayslipTables>, ownerId: string): Promise<Month | null> => {
  const issued = db
    .selectFrom("payslip_receipt")
    .select(({ fn }) => fn.max("month").as("last"))
    .where("status", "=", "issued");
  const { last } = await (
    ownerId === agreementId
      ? issued
      : issued.where((eb) => eb.or([eb("employee_id", "=", ownerId), eb("business_id", "=", ownerId)]))
  ).executeTakeFirstOrThrow();
  return (last as Month | null) && monthAfter(last as Month);
};

const later = (one: Month, other: Month | null): Month => (other !== null && other > one ? other : one);

// The first month of an employee is their business's, or the one they started in.
const startOf = async (db: Kysely<PayslipTables>, employeeId: string): Promise<Month | null | undefined> => {
  const person = await db
    .selectFrom("payslip_employee")
    .innerJoin("payslip_business", "payslip_business.id", "payslip_employee.business_id")
    .select(["started_on", "first_month"])
    .where("payslip_employee.id", "=", employeeId)
    .executeTakeFirst();
  return person && person.first_month && later(person.first_month, person.started_on.slice(0, 7));
};
const firstOfBusinesses = async (db: Kysely<PayslipTables>, ownerId: string): Promise<Month | null> => {
  const all = db.selectFrom("payslip_business").select(({ fn }) => fn.min("first_month").as("first"));
  const asked = ownerId === agreementId ? all : all.where("id", "=", ownerId);
  return (await asked.executeTakeFirstOrThrow()).first as Month | null;
};

// The first month without a receipt, which is the one its data are asked for: it is made when the next one starts. Null when nobody
// said the business's first month.
export const firstOpenOf = async (db: Kysely<PayslipTables>, ownerId: string): Promise<Month | null> => {
  const own = await startOf(db, ownerId);
  const start = own === undefined ? await firstOfBusinesses(db, ownerId) : own;
  return start && later(start, await openFromOf(db, ownerId));
};

const stillIn = (leftOn: string | null, month: Month): boolean => leftOn === null || leftOn >= `${month}-01`;

// The one whose receipts come next: the first open of anyone who works in it.
export const nextToMake = async (db: Kysely<PayslipTables>): Promise<Month | null> => {
  const people = await db.selectFrom("payslip_employee").select(["id", "left_on"]).execute();
  const months: Month[] = [];
  for (const { id, left_on: leftOn } of people) {
    const month = await firstOpenOf(db, id);
    if (month && stillIn(leftOn, month)) months.push(month);
  }
  return months.sort()[0] ?? null;
};
