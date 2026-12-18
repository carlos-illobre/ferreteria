// CU-15: the route of Costos fijos.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const ExpensesScreen = lazy(() => import("@features/expenses/ExpensesScreen").then((m) => m.ExpensesScreen));

export const route: ScreenRoute = {
  id: "expenses",
  path: "/expenses",
  title: "Costos fijos",
  Screen: ExpensesScreen,
};
