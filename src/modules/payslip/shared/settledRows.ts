// ADR-0061 §3: what is stored about an employee, their business and the agreement, as the sums read it. Rows are only added: a
// newer one counts from its month on, and what an older month reads stays as it was.
import type { Month } from "./monthTypes";
import type { ScaleContent } from "./scaleContent";
import type { SettingId } from "./settings";

export interface SettingRow {
  setting: SettingId;
  version: number;
  from: Month;
  until: Month | null;
  content: unknown;
  source: string;
  // What it was confirmed for, if it depends on something else (settingBasis.ts).
  basis?: unknown;
}

export interface ScaleRow {
  version: number;
  content: ScaleContent;
}

export interface Stay {
  startedOn: string;
  leftOn: string | null;
}

export interface PayrollRecord {
  // earlier: when they worked before in the same business, with the same CUIL (RF-RS-09); without any, nothing.
  employee: Stay & { earlier?: readonly Stay[] };
  // Everybody of their business, and the first month with no receipt of any of them; null if there is none.
  staff: { people: readonly Stay[]; openFrom: Month | null };
  // The employee's, their business's and the agreement's: each setting has only one owner.
  rows: readonly SettingRow[];
  scales: readonly ScaleRow[];
}

// Of those that had started by a month, the one that starts last; between two of the same month, the last one written. So a change
// written for a later month stays when an earlier one is written after it, and one that has ended does not bring an older one back
// (RF-RS-22, RF-RS-63).
export const startedBy = <T extends { version: number }>(
  rows: readonly T[],
  fromOf: (row: T) => Month,
  month: Month,
): T | undefined =>
  rows
    .filter((row) => fromOf(row) <= month)
    .toSorted((one, other) => fromOf(other).localeCompare(fromOf(one)) || other.version - one.version)[0];

export const rowIn = (
  rows: readonly SettingRow[],
  setting: SettingId,
  month: Month,
): SettingRow | undefined => {
  const ofSetting = rows.filter((row) => row.setting === setting);
  const row = startedBy(ofSetting, ({ from }) => from, month);
  return month <= (row?.until ?? month) ? row : undefined;
};
