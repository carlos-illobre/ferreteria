// CU-26: the route of Empleado.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const EmployeeScreen = lazy(() => import("@features/payslips/EmployeeScreen").then((m) => m.EmployeeScreen));

export const route: ScreenRoute = {
  id: "employee",
  path: "/employee/:id",
  title: "Empleado",
  Screen: EmployeeScreen,
  parent: "employees",
};
