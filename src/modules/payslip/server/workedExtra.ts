// RF-RS-57 RF-RS-62: what a voluntary extra would be from a month on, and what has to be confirmed before it can be trusted.
import type { Kysely } from "kysely";
import type { Month, MonthNews } from "../shared/monthTypes";
import type { WorkedExtra } from "../shared/payrollViews";
import type { SettingId } from "../shared/settings";
import { rowIn } from "../shared/settledRows";
import { settleMonth } from "../shared/settleMonth";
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
// Stored once, it cannot follow the cash shortage nor the kilometres of each month.
const amounts = { cashShortage: 0, driving: 0 };
// What moves a pay in hand or gross; the business's own costs do not.
const dependsOn = new Set<SettingId | "scale">([
  ...(["category", "seniorityFrom", "hours", "agreedPay", "dues"] as const),
  ...(["dressesWindows", "drivesFar", "collectsMoney"] as const),
  ...(["law", "bases", "scale"] as const),
]);
const isNeeded = (setting: SettingId | "scale"): boolean =>
  dependsOn.has(setting) || setting.startsWith("choice.");

export const workedExtra = async (
  db: Kysely<PayslipTables>,
  { employeeId, from }: { employeeId: string; from: Month },
): Promise<WorkedExtra> => {
  const record = await readRecord(db, employeeId);
  // As if it were on account: that is how it is worked out.
  const rows = record.rows.filter(({ setting }) => setting !== "agreedKind");
  const { agreed, pending } = settleMonth({ ...record, rows }, { month: from, news, amounts, isUsual: true });
  return {
    lacking: pending.map(({ setting }) => setting).filter(isNeeded),
    extra: agreed?.extra ?? null,
    pay: rowIn(rows, "agreedPay", from)?.content ?? null,
  };
};
