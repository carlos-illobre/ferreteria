// CU-26: the route of Empleados.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const EmployeesScreen = lazy(() =>
  import("@features/payslips/EmployeesScreen").then((m) => m.EmployeesScreen),
);

export const route: ScreenRoute = {
  id: "employees",
  path: "/employees",
  title: "Empleados",
  Screen: EmployeesScreen,
};
