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
    lines.reduce((sum, line) => (line.group === group && line.kind === kind ? sum + line.cents : sum), 0);
  return order.map((group) => ({
    group,
    fromEmployee: sumOf(group, "deduction"),
    fromEmployer: sumOf(group, "employer"),
  }));
};
