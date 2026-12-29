// RF-RS-19: whether what the law does not order takes more than 20 % of the pay (LCT art. 133).
import type { Concept } from "./monthTypes";
import { totalsOf } from "./totalsOf";
import type { PayslipLine } from "./types";

export const hasHighDeductions = (lines: readonly PayslipLine[], concepts: readonly Concept[]): boolean => {
  const byLaw = new Set(concepts.filter(({ isByLaw }) => isByLaw).map(({ id }) => id));
  const { deductions, gross } = totalsOf(lines.filter(({ id }) => !byLaw.has(id)));
  return deductions * 5 > gross;
};
