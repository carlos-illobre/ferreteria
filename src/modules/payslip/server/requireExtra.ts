// RF-RS-57 RF-RS-62: a voluntary extra is stored for good: before that, it is worked out again for the month it starts in, with
// everything it depends on already confirmed, and any other number is refused.
import type { Month, MonthNews } from "../shared/monthTypes";
import type { Contents, SettingId } from "../shared/settings";
import { rowIn, type SettingRow } from "../shared/settledRows";
import { settleMonth } from "../shared/settleMonth";
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipWrite } from "./payslipWrite";
import { readRecord } from "./readRecord";

const news: MonthNews = {
  ...{ absences: 0, extraMinutes50: 0, extraMinutes100: 0, minutesAboveDay: 0, holidays: 0, holidaysOff: 0 },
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

type Voluntary = Extract<Contents["agreedKind"], { kind: "voluntary" }>;

const isOfPay = (pay: Voluntary["pay"], row: SettingRow | undefined): boolean =>
  JSON.stringify(pay) === JSON.stringify(row?.content);

export const requireExtra = async (
  { db }: PayslipWrite,
  { employeeId, from }: { employeeId: string; from: Month },
  { extra, pay }: Voluntary,
): Promise<void> => {
  const record = await readRecord(db, employeeId);
  // As if it were on account: that is how it is worked out.
  const rows = record.rows.filter(({ setting }) => setting !== "agreedKind");
  const { agreed, pending } = settleMonth({ ...record, rows }, { month: from, news, amounts });
  const lacking = pending.map(({ setting }) => setting).filter(isNeeded);
  if (lacking.length > 0) throw payslipRefusals.pending(lacking);
  if (!isOfPay(pay, rowIn(rows, "agreedPay", from)) || agreed?.extra !== extra)
    throw payslipRefusals.changed();
};
