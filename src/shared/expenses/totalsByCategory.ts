// Fixed costs added up by category (CU-15).
import type { FixedCost } from "./types";

// What each category adds up to, in the order the costs first show each one.
export const totalsByCategory = (costs: readonly FixedCost[]): [string, number][] => {
  const totals = new Map<string, number>();
  costs.forEach(({ category, amount }) => totals.set(category, (totals.get(category) ?? 0) + amount));
  return [...totals];
};
