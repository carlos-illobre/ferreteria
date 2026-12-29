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
}

export interface ScaleRow {
  version: number;
  content: ScaleContent;
}

export interface PayrollRecord {
  employee: { startedOn: string; leftOn: string | null };
  // The employee's, their business's and the agreement's: each setting has only one owner.
  rows: readonly SettingRow[];
  scales: readonly ScaleRow[];
}

export const newestOf = <T extends { version: number }>(rows: readonly T[]): T | undefined =>
  rows.toSorted((one, other) => other.version - one.version)[0];

// The last one written among those that had started by the month: if that one has ended, there is none.
export const rowIn = (
  rows: readonly SettingRow[],
  setting: SettingId,
  month: Month,
): SettingRow | undefined => {
  const row = newestOf(rows.filter((one) => one.setting === setting && one.from <= month));
  return month <= (row?.until ?? month) ? row : undefined;
};
