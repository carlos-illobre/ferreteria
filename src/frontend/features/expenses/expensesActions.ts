import { batch } from "@preact/signals";
import { showToast } from "@lib/ui/index";
import { insertAt } from "@shared/arrays/insertAt";
import { isTax } from "@shared/expenses/isTax";
import type { CostRow } from "./api";
import type { Expenses } from "./createExpenses";

export type NewCost = Omit<CostRow, "id" | "icon">;

export interface ExpensesActions {
  pickCategory: (category: string | null) => void;
  add: (cost: NewCost) => void;
  // RF-RE-03: a recurring cost confirmed with one tap, paid today; the id of the cost it becomes.
  confirm: (id: string) => string | null;
}

let nextId = 1;

const without = <T>(list: T[], item: T): T[] => list.filter((each) => each !== item);

export const expensesActions = (expenses: Expenses): ExpensesActions => {
  const { costs, recurring } = expenses;
  return {
    pickCategory: (category) => (expenses.category.value = category),
    add: (cost) => {
      const row: CostRow = { ...cost, id: `n${nextId++}`, icon: isTax(cost) ? "landmark" : "zap" };
      costs.value = [...costs.value, row];
      const undo = (): void => void (costs.value = without(costs.value, row));
      showToast({ text: "Se anotó el costo fijo", isOk: true, onUndo: undo });
    },
    confirm: (id) => {
      const index = recurring.value.findIndex((each) => each.id === id);
      const line = recurring.value[index];
      if (!line) return null;
      const row: CostRow = {
        ...line,
        id: `n${nextId++}`,
        paidOn: expenses.data.today,
        isRecurring: true,
        receiptName: null,
      };
      batch(() => {
        recurring.value = without(recurring.value, line);
        costs.value = [...costs.value, row];
      });
      const undo = (): void =>
        batch(() => {
          recurring.value = insertAt(recurring.value, index, line);
          costs.value = without(costs.value, row);
        });
      showToast({ text: `Se confirmó «${line.name}»`, isOk: true, onUndo: undo });
      return row.id;
    },
  };
};
