// CU-14 RF-CC-04: what the customers owe in all, and who owes the most.
import type { BarsItem } from "@modules/ui-kit/client/ui/index";
import { sumBy } from "@shared/arrays/sumBy";
import type { CustomerSummary, MonthCollected } from "@shared/customers/types";

export interface DebtSummary {
  total: number;
  debtors: number;
  // The four who owe the most, most first.
  top: CustomerSummary[];
  // Blocked customers who still owe: the ones to chase.
  overdue: CustomerSummary[];
}

export const debtSummary = (customers: CustomerSummary[]): DebtSummary => {
  const owing = customers.filter(({ debt }) => debt > 0);
  return {
    total: sumBy(owing, ({ debt }) => debt),
    debtors: owing.length,
    top: [...owing].sort((a, b) => b.debt - a.debt).slice(0, 4),
    overdue: owing.filter(({ isBlocked }) => isBlocked),
  };
};

// The bars reach up to the next power of ten of the best month ($ 740.000 → $ 1.000.000), this month
// in the action colour.
export const collectedBars = (months: MonthCollected[]): BarsItem[] => {
  const top = 10 ** Math.ceil(Math.log10(Math.max(1, ...months.map(({ amount }) => amount))));
  return months.map(({ month, amount }, index) => ({
    label: month,
    // More given back than paid in a month (RF-VE-08): no bar.
    value: Math.max(0, Math.round((100 * amount) / top)),
    state: index === months.length - 1 ? "today" : undefined,
  }));
};
