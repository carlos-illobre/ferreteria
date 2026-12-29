// RF-RS-04 RF-RS-62 RF-RS-65: approving and issuing go through here and take the lines from it. Neither happens with a datum missing or
// not confirmed, an amount of the month nobody wrote, facts that cannot be true, or a net below zero.
import { lackedBy } from "../shared/agreedPart";
import type { WorkedLine } from "../shared/monthTypes";
import type { SettledMonth } from "../shared/settleMonth";
import { withIncomeTax } from "../shared/withIncomeTax";
import { payslipRefusals } from "./payslipRefusals";

// What is added to the scale is not something to fill in: what it lacked is.
const lackingIn = ({ agreed }: SettledMonth, missing: readonly string[]): string[] => [
  ...new Set([...missing.filter((id) => id !== "agreedExtra"), ...lackedBy(agreed)]),
];

export const requireSettled = (settled: SettledMonth): WorkedLine[] => {
  if (settled.pending.length > 0) {
    throw payslipRefusals.pending(settled.pending.map(({ setting }) => setting));
  }
  const worked = withIncomeTax(settled.facts);
  if (!worked.lines) {
    throw worked.problems.length > 0
      ? payslipRefusals.impossible()
      : payslipRefusals.pending(lackingIn(settled, worked.missing));
  }
  if (worked.warnings.length > 0) throw payslipRefusals.belowZero();
  return worked.lines;
};
