// CU-15: the screen's store, read by any of its pieces.
import { useStore } from "@lib/store/useStore";
import { ExpensesContext, type ExpensesStore } from "./ExpensesContext";

export const useExpenses = (): ExpensesStore => useStore(ExpensesContext);
