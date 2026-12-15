// CU-15 RF-RE-03
import type { JSX } from "preact";
import { useLayoutEffect, useState } from "preact/hooks";
import { devCase } from "@lib/dev/devCase";
import { useStoredView, useViewport, type ViewChoice } from "@lib/ui/index";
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

// ?view= (development only) is the mockup's «Vista»; otherwise the last one chosen.
const viewOfUrl = (): ViewChoice | undefined => {
  const view = devCase("view");
  return view === "board" || view === "list" ? view : undefined;
};

// Costos fijos: note the month's fixed costs and taxes paid, and confirm the recurring ones, as a list
// or as a board («Para confirmar», «Pagados»).
export const ExpensesScreen = (): JSX.Element | null => {
  const [expenses, setExpenses] = useState<ExpensesStore | null>(null);
  const isPhone = useViewport().isPhone.value;
  const stored = useStoredView("expenses", viewOfUrl());
  useLayoutEffect(() => {
    void getExpensesData().then((data) => {
      const store = createExpenses(data);
      setExpenses({ ...store, ...expensesActions(store) });
    });
  }, []);
  if (!expenses) return null;
  const isBoard = stored.view === "board";
  return (
    <ExpensesContext.Provider value={expenses}>
      <HeadActions {...stored} />
      {isPhone ? <ExpensesPhone isBoard={isBoard} /> : <ExpensesDesktop isBoard={isBoard} />}
      <Adding expenses={expenses} />
    </ExpensesContext.Provider>
  );
};
