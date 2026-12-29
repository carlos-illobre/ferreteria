// RF-RS-33 RF-RS-65: a sheet whose figures do not belong together, or with a net below zero, is never drawn: whoever builds it
// made a mistake, and this is the last place to see it.
import { amountInWords } from "../shared/amountInWords";
import { totalsOf } from "../shared/totalsOf";
import type { LineKind } from "../shared/types";
import type { PayslipSheet, SheetRow } from "./payslipSheet";

const linesOf = (
  kind: LineKind,
  rows: readonly SheetRow[],
): { id: string; kind: LineKind; cents: number }[] =>
  rows.map(({ name, cents }) => ({ id: name, kind, cents }));

const areTotals = ({ rows, totals }: PayslipSheet): boolean => {
  const added = totalsOf([
    ...[...linesOf("taxable", rows.taxable), ...linesOf("nonTaxable", rows.nonTaxable)],
    ...linesOf("deduction", rows.deductions),
    ...linesOf("employer", [...rows.employer, ...rows.agreement]),
  ]);
  return (Object.keys(added) as (keyof typeof added)[]).every((name) => added[name] === totals[name]);
};

const areGroups = ({ groups, totals }: PayslipSheet): boolean =>
  groups.reduce((sum, { fromEmployee, fromEmployer }) => sum + fromEmployee + fromEmployer, totals.net) ===
  totals.cost;

const checks: readonly (readonly [string, (payslip: PayslipSheet) => boolean])[] = [
  ["The net is below zero", ({ totals }) => totals.net >= 0],
  ["The rows do not add to the totals", areTotals],
  ["The groups and the net do not add to the cost", areGroups],
  ["The words are not the net's", ({ netInWords, totals }) => netInWords === amountInWords(totals.net)],
];

export const checkSheet = (payslip: PayslipSheet): void => {
  const wrong = checks.find(([, isTrue]) => !isTrue(payslip));
  if (wrong) throw new Error(wrong[0]);
};
