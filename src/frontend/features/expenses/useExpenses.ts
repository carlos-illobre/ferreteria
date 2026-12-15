import { useContext } from "preact/hooks";
import { ExpensesContext, type ExpensesStore } from "./ExpensesContext";

export const useExpenses = (): ExpensesStore => useContext(ExpensesContext) as ExpensesStore;
