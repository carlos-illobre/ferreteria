// The estimated result of a period (CU-16).
import type { PeriodReport } from "./types";

// The estimated profit minus the fixed costs: an estimate, not an accounting balance (CU-16).
export const periodResult = ({ profit, fixedCosts }: PeriodReport): number => profit - fixedCosts;
