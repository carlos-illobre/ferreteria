// RF-RS-05 RF-RS-15 ADR-0061 §3: what the amounts that are not paid every month were written for, kept with them: the dates the person
// started and left, and their usual pay. Once those are others, each is asked again.
import { noNews } from "./agreedExtra";
import { calculate } from "./calculate";
import { onceConcepts } from "./commerceOnce";
import type { Month } from "./monthTypes";
import type { PayrollRecord } from "./settledRows";
import { type AskedMonth, type MonthAmounts, type SettledMonth, settleMonth } from "./settleMonth";
import { totalsOf } from "./totalsOf";

export interface WrittenMonth extends AskedMonth {
  amounts: MonthAmounts;
  // Null: nobody kept it.
  writtenFor: unknown;
}

// What the month pays without news, before the deductions; null while something is missing to know it. What is only taken off is left
// out: a base that nobody loaded changes no pay.
const usualPay = (record: PayrollRecord, month: Month): number | null => {
  const amounts = { cashShortage: 0, driving: 0 };
  const { facts } = settleMonth(record, { month, news: noNews, amounts, isUsual: true });
  const paid = facts.concepts.filter(({ kind }) => kind === "taxable" || kind === "nonTaxable");
  const { lines } = calculate({ ...facts, concepts: paid });
  return lines && totalsOf(lines).gross;
};

export const writtenForNow = (record: PayrollRecord, month: Month): unknown => [
  record.employee.startedOn,
  record.employee.leftOn,
  usualPay(record, month),
];

// The ones that still stand. One whose line is no longer in the month stays, to say that it has no place (ADR-0061 §4).
export const standingAmounts = (record: PayrollRecord, written: WrittenMonth): MonthAmounts => {
  const { month, news, amounts, writtenFor } = written;
  if (writtenFor === null) return amounts;
  if (JSON.stringify(writtenFor) === JSON.stringify(writtenForNow(record, month))) return amounts;
  const asked = new Set(onceConcepts({ month, news, employment: record.employee }).map(({ id }) => id));
  return Object.fromEntries(Object.entries(amounts).filter(([id]) => !asked.has(id)));
};

export const settleWritten = (
  record: PayrollRecord,
  written: WrittenMonth,
): SettledMonth & { amounts: MonthAmounts } => {
  const amounts = standingAmounts(record, written);
  return { ...settleMonth(record, { ...written, amounts }), amounts };
};
