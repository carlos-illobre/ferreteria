import { viewTransition } from "@lib/motion/viewTransition";
import { showToast } from "@lib/ui/index";
import { isTax } from "@shared/expenses/isTax";
import type { CostRow } from "./api";
import type { Expenses } from "./createExpenses";

export type NewCost = Omit<CostRow, "id" | "icon">;

export interface ExpensesActions {
  pickCategory: (category: string | null) => void;
  add: (cost: NewCost) => void;
  // RF-RE-03: a recurring cost confirmed with one tap, paid today.
  confirm: (id: string) => void;
}

let nextId = 1;

// The rows and the recurring lines slide to their place (type «costs», CostTable and ToConfirm).
const moveRows = (update: () => void): void => viewTransition(update, { types: ["costs"] });

const without = <T>(list: T[], item: T): T[] => list.filter((each) => each !== item);

export const expensesActions = (expenses: Expenses): ExpensesActions => {
  const { costs, recurring } = expenses;
  return {
    pickCategory: (category) => moveRows(() => (expenses.category.value = category)),
    add: (cost) => {
      const row: CostRow = { ...cost, id: `n${nextId++}`, icon: isTax(cost) ? "landmark" : "zap" };
      moveRows(() => (costs.value = [...costs.value, row]));
      const undo = (): void => moveRows(() => (costs.value = without(costs.value, row)));
      showToast({ text: "Se anotó el costo fijo", isOk: true, onUndo: undo });
    },
    confirm: (id) => {
      const index = recurring.value.findIndex((each) => each.id === id);
      const line = recurring.value[index];
      if (!line) return;
      const row: CostRow = { ...line, paidOn: expenses.data.today, isRecurring: true, receiptName: null };
      moveRows(() => {
        recurring.value = without(recurring.value, line);
        costs.value = [...costs.value, row];
      });
      const undo = (): void =>
        moveRows(() => {
          recurring.value = [...recurring.value.slice(0, index), line, ...recurring.value.slice(index)];
          costs.value = without(costs.value, row);
        });
      showToast({ text: `Se confirmó «${line.name}»`, isOk: true, onUndo: undo });
    },
  };
};
