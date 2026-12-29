// RF-RS-05 RF-RS-15 ADR-0061 §3: what the amounts that are not paid every month were written for, kept with them: the dates the person
// started and left, and their usual pay. The income tax, also for what that month pays. Once those are others, each is asked again.
import { noNews } from "./agreedExtra";
import { calculate } from "./calculate";
import { onceConcepts } from "./commerceOnce";
import type { Month, MonthFacts } from "./monthTypes";
import type { PayrollRecord } from "./settledRows";
import { type AskedMonth, type MonthAmounts, type SettledMonth, settleMonth } from "./settleMonth";
import { totalsOf } from "./totalsOf";

export interface WrittenMonth extends AskedMonth {
  amounts: MonthAmounts;
  // Null: nobody kept it.
  writtenFor: unknown;
  // The same, of the income tax; undefined: nobody kept it.
  taxFor?: unknown;
}

export type SentAmounts = Partial<Record<keyof MonthAmounts, number | undefined>>;

// What is paid before the deductions; null while something is missing to know it. What is only taken off is left out: a base that
// nobody loaded changes no pay.
const grossOf = (facts: MonthFacts): number | null => {
  const concepts = facts.concepts.filter(({ kind }) => kind === "taxable" || kind === "nonTaxable");
  const ids = new Set(concepts.map(({ id }) => id));
  const corrections = Object.fromEntries(
    Object.entries({ ...facts.corrections }).filter(([id]) => ids.has(id)),
  );
  const { lines } = calculate({ ...facts, concepts, corrections });
  return lines && totalsOf(lines).gross;
};

// What a month without news pays.
const usualPay = (record: PayrollRecord, month: Month): number | null => {
  const amounts = { cashShortage: 0, driving: 0 };
  return grossOf(settleMonth(record, { month, news: noNews, amounts, isUsual: true }).facts);
};

export const writtenForNow = (record: PayrollRecord, month: Month): unknown => [
  record.employee.startedOn,
  record.employee.leftOn,
  usualPay(record, month),
];

const taxForNow = (record: PayrollRecord, asked: AskedMonth): unknown => [
  writtenForNow(record, asked.month),
  grossOf(settleMonth(record, asked).facts),
];

const isSame = (one: unknown, other: unknown): boolean => JSON.stringify(one) === JSON.stringify(other);

// One whose line is no longer in the month stays, to say that it has no place (ADR-0061 §4).
const standingOnce = (record: PayrollRecord, written: WrittenMonth): MonthAmounts => {
  const { month, news, amounts, writtenFor } = written;
  if (writtenFor === null || isSame(writtenFor, writtenForNow(record, month))) return amounts;
  const asked = new Set(onceConcepts({ month, news, employment: record.employee }).map(({ id }) => id));
  return Object.fromEntries(Object.entries(amounts).filter(([id]) => !asked.has(id)));
};

// The ones that still stand.
export const standingAmounts = (record: PayrollRecord, written: WrittenMonth): MonthAmounts => {
  const amounts = standingOnce(record, written);
  const { taxFor } = written;
  if (amounts.incomeTax === undefined || taxFor === undefined) return amounts;
  if (isSame(taxFor, taxForNow(record, { ...written, amounts }))) return amounts;
  return Object.fromEntries(Object.entries(amounts).filter(([id]) => id !== "incomeTax"));
};

// The ones with a line in the month; the income tax has none until it is asked.
export const placedAmounts = (
  record: PayrollRecord,
  { month, news, amounts }: WrittenMonth,
): MonthAmounts => {
  const { concepts } = settleMonth(record, { month, news }).facts;
  const placed = new Set([...concepts.map(({ id }) => id), "incomeTax"]);
  return Object.fromEntries(Object.entries(amounts).filter(([id]) => placed.has(id)));
};

type Kept = SentAmounts & Pick<WrittenMonth, "writtenFor" | "taxFor">;

// What is stored once somebody writes: what each was written for, as it is now. The tax that was not touched keeps its own; one that
// has to be asked again and was not answered stays, to go on being asked.
export const keptAmounts = (record: PayrollRecord, stored: WrittenMonth, sent: SentAmounts): Kept => {
  const kept = { ...sent, writtenFor: writtenForNow(record, stored.month) };
  const standing = standingAmounts(record, stored).incomeTax;
  if (sent.incomeTax === standing)
    return { ...kept, incomeTax: stored.amounts.incomeTax, taxFor: stored.taxFor };
  if (sent.incomeTax === undefined) return kept;
  return { ...kept, taxFor: taxForNow(record, { ...stored, amounts: sent as MonthAmounts }) };
};

export const settleWritten = (
  record: PayrollRecord,
  written: WrittenMonth,
): SettledMonth & { amounts: MonthAmounts } => {
  const amounts = standingAmounts(record, written);
  const settled = settleMonth(record, { ...written, amounts });
  // Under the pay it is asked from, one that was taken off is still asked; a «No corresponde» is not.
  const isTaxAsked = amounts.incomeTax === undefined && (written.amounts.incomeTax ?? 0) > 0;
  return { ...settled, facts: { ...settled.facts, isTaxAsked }, amounts };
};
