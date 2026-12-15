import { createContext } from "preact";
import type { Expenses } from "./createExpenses";
import type { ExpensesActions } from "./expensesActions";

export type ExpensesStore = Expenses & ExpensesActions;

// The month's costs and what to do with them, for every piece of Costos fijos (read it with useExpenses).
export const ExpensesContext = createContext<ExpensesStore | null>(null);
