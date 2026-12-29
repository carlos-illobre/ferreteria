// RF-RS-57 RF-RS-59: what a month without news pays an employee and costs the business, next to what the scale alone would pay. Null
// while something is missing: there is no amount to show.
import type { Kysely } from "kysely";
import { calculate } from "../shared/calculate";
import type { Month, MonthNews } from "../shared/monthTypes";
import type { OrdinaryMonth } from "../shared/payrollViews";
import { settleMonth } from "../shared/settleMonth";
import { totalsOf } from "../shared/totalsOf";
import { readRecord } from "./readRecord";
import type { PayslipTables } from "./tables";

const news: MonthNews = {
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

export const ordinaryMonth = async (
  db: Kysely<PayslipTables>,
  employeeId: string,
  month: Month,
): Promise<OrdinaryMonth | null> => {
  const { facts, agreed } = settleMonth(await readRecord(db, employeeId), { month, news, isUsual: true });
  const { lines } = calculate(facts);
  const none = [{ from: month, until: month, value: 0, source: "" }];
  const { lines: least } = calculate({ ...facts, values: { ...facts.values, agreedExtra: none } });
  if (!lines || !least) return null;
  const { net, gross, cost } = totalsOf(lines);
  const { extra, isBelowScale } = { extra: 0, isBelowScale: false, ...agreed };
  return { net, gross, cost, leastNet: totalsOf(least).net, isBelowScale, extra: Number(extra) };
};
