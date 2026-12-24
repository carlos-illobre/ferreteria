// CU-15 RF-RE-03 RF-GE-05 RNF-08: what is done in Costos fijos shows at once and is sent 5 s later, unless
// «Deshacer» (sendWithUndo); a send that fails stays in a notice with «Reintentar».
import { batch } from "@preact/signals";
import { sendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import { insertAt } from "@shared/arrays/insertAt";
import type { AddCost } from "@shared/expenses/types";
import { addCost, confirmCost } from "./api";
import { costIcon, type CostRow } from "./costRows";
import type { Expenses } from "./createExpenses";

export interface ExpensesActions {
  pickCategory: (category: string | null) => void;
  add: (cost: AddCost) => void;
  // RF-RE-03: a recurring cost confirmed with one tap, paid today; the id of the cost it becomes.
  confirm: (id: string) => string | null;
}

let nextId = 1;

const without = <T>(list: T[], item: T): T[] => list.filter((each) => each !== item);

const add = ({ costs }: Expenses, cost: AddCost): void => {
  const { category, name, paidOn, amount, isRecurring, receiptName } = cost;
  const shown = { category, name, paidOn, amount, isRecurring, receiptName, icon: costIcon(cost) };
  const row: CostRow = { ...shown, id: `n${nextId++}` };
  costs.value = [...costs.value, row];
  sendWithUndo({
    toast: { text: "Se anotó el costo fijo", isOk: true },
    send: (key) => addCost(cost, key),
    undo: () => (costs.value = costs.value.filter(({ id }) => id !== row.id)),
    failedText: `No se pudo guardar «${name}»`,
    savedText: `Se guardó «${name}»`,
  });
};

const confirm = (expenses: Expenses, id: string): string | null => {
  const { costs, recurring } = expenses;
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
  sendWithUndo({
    toast: { text: `Se confirmó «${line.name}»`, isOk: true },
    send: (key) => confirmCost(line.id, key),
    undo: () =>
      batch(() => {
        recurring.value = insertAt(recurring.value, index, line);
        costs.value = without(costs.value, row);
      }),
    failedText: `No se pudo confirmar «${line.name}»`,
    savedText: `Se confirmó «${line.name}»`,
  });
  return row.id;
};

export const expensesActions = (expenses: Expenses): ExpensesActions => ({
  pickCategory: (category) => (expenses.category.value = category),
  add: (cost) => add(expenses, cost),
  confirm: (id) => confirm(expenses, id),
});
