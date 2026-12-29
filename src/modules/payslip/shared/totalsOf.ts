// RF-RS-17 ADR-0061 §2: the totals of a receipt, adding lines already rounded.
import type { LineKind, PayslipLine, PayslipTotals } from "./types";

export const totalsOf = (lines: readonly PayslipLine[]): PayslipTotals => {
  const sumOf = (kind: LineKind): number =>
    lines.filter((line) => line.kind === kind).reduce((sum, { cents }) => sum + cents, 0);
  const taxable = sumOf("taxable");
  const nonTaxable = sumOf("nonTaxable");
  const deductions = sumOf("deduction");
  const employer = sumOf("employer");
  const gross = taxable + nonTaxable;
  return {
    taxable,
    nonTaxable,
    gross,
    deductions,
    net: gross - deductions,
    employer,
    cost: gross + employer,
  };
};
