// CU-15 RF-RE-03
import type { JSX } from "preact";
import { useLayoutEffect, useState } from "preact/hooks";
import { useViewport } from "@lib/ui/index";
import { getExpensesData } from "./api";
import { AddCostDialog } from "./components/AddCostDialog";
import { ExpensesDesktop } from "./components/ExpensesDesktop";
import { ExpensesPhone } from "./components/ExpensesPhone";
import { HeadActions } from "./components/HeadActions";
import { createExpenses } from "./createExpenses";
import { expensesActions } from "./expensesActions";
import { ExpensesContext, type ExpensesStore } from "./ExpensesContext";

const Adding = ({ expenses }: { expenses: ExpensesStore }): JSX.Element | null =>
  expenses.isAdding.value ? <AddCostDialog onClose={() => (expenses.isAdding.value = false)} /> : null;

// Costos fijos: note the month's fixed costs and taxes paid, and confirm the recurring ones.
export const ExpensesScreen = (): JSX.Element | null => {
  const [expenses, setExpenses] = useState<ExpensesStore | null>(null);
  const isPhone = useViewport().isPhone.value;
  useLayoutEffect(() => {
    void getExpensesData().then((data) => {
      const store = createExpenses(data);
      setExpenses({ ...store, ...expensesActions(store) });
    });
  }, []);
  if (!expenses) return null;
  return (
    <ExpensesContext.Provider value={expenses}>
      <HeadActions />
      {isPhone ? <ExpensesPhone /> : <ExpensesDesktop />}
      <Adding expenses={expenses} />
    </ExpensesContext.Provider>
  );
};
