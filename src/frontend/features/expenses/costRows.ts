// CU-15: the costs as the screen draws them, each with its category's icon.
import type { IconName } from "@modules/ui-kit/client/ui/index";
import { isTax } from "@shared/expenses/isTax";
import type { ExpensesData, FixedCost, RecurringCost } from "@shared/expenses/types";

// A cost as the screen draws it: with its icon.
export type CostRow = FixedCost & { icon: IconName };
export type RecurringRow = RecurringCost & { icon: IconName };

// The screen's data, each cost with its icon.
export type ExpensesScreenData = Omit<ExpensesData, "costs" | "recurring"> & {
  costs: CostRow[];
  recurring: RecurringRow[];
};

// RF-RE-03: a tax shows the building; any other cost, the bolt.
export const costIcon = (cost: { category: string }): IconName => (isTax(cost) ? "landmark" : "zap");

export const costRows = (data: ExpensesData): ExpensesScreenData => ({
  ...data,
  costs: data.costs.map((cost) => ({ ...cost, icon: costIcon(cost) })),
  recurring: data.recurring.map((cost) => ({ ...cost, icon: costIcon(cost) })),
});
