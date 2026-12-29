// RF-RS-04 RF-RS-62 RF-RS-65: approving and issuing go through here and take the lines from it. Neither happens with a datum missing or
// not confirmed, an amount of the month nobody wrote, facts that cannot be true, or a net below zero.
import type { WorkedLine } from "../shared/monthTypes";
import type { SettledMonth } from "../shared/settleMonth";
import { withIncomeTax } from "../shared/withIncomeTax";
import { payslipRefusals } from "./payslipRefusals";

export const requireSettled = (settled: SettledMonth): WorkedLine[] => {
  if (settled.pending.length > 0) throw payslipRefusals.pending();
  const worked = withIncomeTax(settled.facts);
  if (!worked.lines) {
    throw worked.problems.length > 0 ? payslipRefusals.impossible() : payslipRefusals.pending();
  }
  if (worked.warnings.length > 0) throw payslipRefusals.belowZero();
  return worked.lines;
};
