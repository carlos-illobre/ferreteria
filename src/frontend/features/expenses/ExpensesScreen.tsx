// CU-15 RF-RE-03 RF-US-22
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { HeadActions, useStoredView, useViewport } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { getExpensesData } from "./api";
import { AddCostDialog } from "./components/AddCostDialog";
import { ExpensesDesktop } from "./components/ExpensesDesktop";
import { ExpensesPhone } from "./components/ExpensesPhone";
import { createExpenses } from "./createExpenses";
import { expensesActions } from "./expensesActions";
import { ExpensesContext, type ExpensesStore } from "./ExpensesContext";

const loadExpenses = async (): Promise<ExpensesStore> => {
  const store = createExpenses(await getExpensesData());
  return { ...store, ...expensesActions(store) };
};

const Adding = ({ expenses }: { expenses: ExpensesStore }): JSX.Element | null =>
  expenses.isAdding.value ? <AddCostDialog onClose={() => (expenses.isAdding.value = false)} /> : null;

// Costos fijos: note the month's fixed costs and taxes paid, and confirm the recurring ones, as a list
// or as a board («Para confirmar», «Pagados»). The categories are a parameter of Administración (CU-15
// «Parámetros»): the header takes there, for whoever may change them (RF-US-22).
export const ExpensesScreen = (): JSX.Element | null => {
  const expenses = useLoaded(loadExpenses, [], { isBeforePaint: true });
  const isPhone = useViewport().isPhone.value;
  const stored = useStoredView("expenses");
  const navigate = useNavigate();
  if (!expenses) return null;
  const categories = {
    label: "Actualizar las categorías",
    icon: "tags" as const,
    help: "Abre Administración para agregar o actualizar las categorías de costos fijos.",
    onClick: () => navigate("/admin?section=exp"),
  };
  return (
    <ExpensesContext.Provider value={expenses}>
      <HeadActions
        actions={canDo("params.business") ? [categories] : []}
        view={stored}
        viewShortcut="expenses.view"
      />
      {isPhone ? (
        <ExpensesPhone isBoard={stored.view === "board"} />
      ) : (
        <ExpensesDesktop isBoard={stored.view === "board"} />
      )}
      <Adding expenses={expenses} />
    </ExpensesContext.Provider>
  );
};
