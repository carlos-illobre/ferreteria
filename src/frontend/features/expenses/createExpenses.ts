// CU-15: the store of Costos fijos: the month's costs, the recurring ones to confirm and the open form.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import type { CostRow, ExpensesScreenData, RecurringRow } from "./costRows";

export interface Expenses {
  data: ExpensesScreenData;
  costs: Signal<CostRow[]>;
  // The recurring ones of this month still to confirm.
  recurring: Signal<RecurringRow[]>;
  // The category filter; null: all of them.
  category: Signal<string | null>;
  isAdding: Signal<boolean>;
  shown: ReadonlySignal<CostRow[]>;
}

export const createExpenses = (data: ExpensesScreenData): Expenses => {
  const costs = signal(data.costs);
  const category = signal<string | null>(null);
  // RF-GE-08: the receipt's box says how much of the month's AI cap is used.
  aiSpend.value = data.spend;
  return {
    data,
    costs,
    recurring: signal(data.recurring),
    category,
    isAdding: signal(false),
    shown: computed(() => costs.value.filter((cost) => !category.value || cost.category === category.value)),
  };
};
