import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import type { CostRow, ExpensesData, RecurringRow } from "./api";

export interface Expenses {
  data: ExpensesData;
  costs: Signal<CostRow[]>;
  // The recurring ones of this month still to confirm.
  recurring: Signal<RecurringRow[]>;
  // The category filter; null: all of them.
  category: Signal<string | null>;
  isAdding: Signal<boolean>;
  shown: ReadonlySignal<CostRow[]>;
}

export const createExpenses = (data: ExpensesData): Expenses => {
  const costs = signal(data.costs);
  const category = signal<string | null>(null);
  return {
    data,
    costs,
    recurring: signal(data.recurring),
    category,
    isAdding: signal(false),
    shown: computed(() => costs.value.filter((cost) => !category.value || cost.category === category.value)),
  };
};
