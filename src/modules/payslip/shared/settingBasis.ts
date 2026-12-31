// RF-RS-57 RF-RS-60 ADR-0061 §3: what a datum was confirmed for, kept with it: once that is something else, the datum is asked again. The day
// the years count from, the day they started; how many people the business employs, how many of them are here; a voluntary extra, what
// else the accountant said of the person it was worked out for.
import type { Month } from "./monthTypes";
import type { PayrollRecord, SettingRow } from "./settledRows";
import type { Contents, SettingId } from "./settings";

// What another datum says in a month, confirmed or proposed.
export type ReadIn = (month: Month) => (setting: SettingId) => unknown;

// Of the person, what moves a pay in hand or gross. The pay agreed is in the extra itself.
const workedOn = [
  ...(["category", "seniorityFrom", "hours", "dues"] as const),
  ...(["collectsMoney", "dressesWindows", "drivesFar"] as const),
];

// Who is loaded in the business and works in a month.
export const headcountIn = ({ staff }: PayrollRecord, month: Month): number =>
  staff.people.filter(
    ({ startedOn, leftOn }) => startedOn.slice(0, 7) <= month && (leftOn ?? month).slice(0, 7) >= month,
  ).length;

type Datum = Pick<SettingRow, "setting" | "content" | "from">;
type Basis = (record: PayrollRecord, datum: Datum, read: ReadIn) => unknown;

const bases: Partial<Record<SettingId, Basis>> = {
  // Hired again, also when they worked before.
  seniorityFrom: ({ employee: { startedOn, earlier = [] } }) =>
    earlier.length ? [startedOn, ...earlier.map((stay) => [stay.startedOn, stay.leftOn])] : startedOn,
  payroll: (record, { from }) => headcountIn(record, from),
  agreedKind: (_, { content, from }, read) =>
    (content as Contents["agreedKind"]).kind === "voluntary" ? workedOn.map(read(from)) : null,
};

// Null: it was confirmed for nothing else.
export const basisOf: Basis = (record, datum, read) => bases[datum.setting]?.(record, datum, read) ?? null;

// In a month that somebody already has a receipt of, how many people there are could not be written again: it is not looked at.
const isClosed = ({ staff }: PayrollRecord, { setting }: SettingRow, month: Month): boolean =>
  setting === "payroll" && month < (staff.openFrom ?? month);

// Whether what it was confirmed for has changed; in one from before it was kept, nobody knows. How many people there are is looked at in
// each month; anything else, in the one it was confirmed from.
export const isBasisGone = (
  record: PayrollRecord,
  row: SettingRow,
  { month, read }: { month: Month; read: ReadIn },
): boolean => {
  if ((row.basis ?? null) === null || isClosed(record, row, month)) return false;
  const now = basisOf(record, row.setting === "payroll" ? { ...row, from: month } : row, read);
  return JSON.stringify(now) !== JSON.stringify(row.basis);
};
