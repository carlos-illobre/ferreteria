import { useStore } from "@lib/store/useStore";
import { ExpensesContext, type ExpensesStore } from "./ExpensesContext";

export const useExpenses = (): ExpensesStore => useStore(ExpensesContext);
