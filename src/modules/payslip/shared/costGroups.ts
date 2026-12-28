// RF-RS-32: the receipt's summary of the cost: each group of what is taken off and of what the business pays on top, and
// the net. Together they are the whole cost (Decreto 407/2026, Annex I art. 5).
import type { CostGroup, WorkedLine } from "./monthTypes";

export interface CostShare {
  group: CostGroup;
  fromEmployee: number;
  fromEmployer: number;
}

const order: readonly CostGroup[] = [
  ...(["socialSecurity", "health", "union", "pami"] as const),
  ...(["workRisk", "chambers", "laborFund", "lifeInsurance"] as const),
];

export const costGroups = (lines: readonly WorkedLine[]): CostShare[] => {
  const sumOf = (group: CostGroup, kind: WorkedLine["kind"]): number =>
    lines
      .filter((line) => (line.group ?? "other") === group && line.kind === kind)
      .reduce((sum, { cents }) => sum + cents, 0);
  const shareOfGroup = (group: CostGroup): CostShare => ({
    ...{ group, fromEmployee: sumOf(group, "deduction"), fromEmployer: sumOf(group, "employer") },
  });
  // What has no group of its own, such as the income tax: only when there is any.
  const other = shareOfGroup("other");
  const isThereOther = other.fromEmployee !== 0 || other.fromEmployer !== 0;
  return [...order.map(shareOfGroup), ...(isThereOther ? [other] : [])];
};
