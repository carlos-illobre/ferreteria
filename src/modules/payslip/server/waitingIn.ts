// RF-RS-11 RF-RS-30 CU-26: who works in a month and has no receipt that counts, in a business that makes them here since that month or
// before; and the months where somebody waits.
import type { Kysely } from "kysely";
import type { Month } from "../shared/monthTypes";
import type { MonthToMake } from "../shared/receiptViews";
import { employedIn } from "./employedIn";
import { monthAfter } from "./openMonths";
import { isMonthOf } from "./requireFirstMonth";
import type { PayslipTables } from "./tables";

export type Waiting = Awaited<ReturnType<typeof employedIn>>[number];

export const waitingIn = async (db: Kysely<PayslipTables>, month: Month): Promise<Waiting[]> => {
  const businesses = await db.selectFrom("payslip_business").select(["id", "first_month"]).execute();
  const open = new Set(businesses.filter((one) => isMonthOf(one.first_month, month)).map(({ id }) => id));
  const current = db.selectFrom("payslip_receipt").select("employee_id").where("month", "=", month);
  const made = new Set(
    (await current.where("status", "!=", "voided").execute()).map((one) => one.employee_id),
  );
  return (await employedIn(db, month)).filter((one) => open.has(one.business_id) && !made.has(one.id));
};

// «Hacer los de diciembre»: each month that ended and still lacks some, so whoever was loaded late holds nobody back; with none, the month
// it is.
export const monthsToMake = async (db: Kysely<PayslipTables>, today: string): Promise<MonthToMake[]> => {
  const { first } = await db
    .selectFrom("payslip_business")
    .select(({ fn }) => fn.min("first_month").as("first"))
    .executeTakeFirstOrThrow();
  const last = today.slice(0, 7);
  const found: MonthToMake[] = [];
  for (let month = (first as Month | null) ?? "9999"; month <= last; month = monthAfter(month)) {
    const { length: count } = await waitingIn(db, month);
    if (count > 0) found.push({ month, count });
  }
  const ended = found.filter(({ month }) => month < last);
  return ended.length > 0 ? ended : found;
};
