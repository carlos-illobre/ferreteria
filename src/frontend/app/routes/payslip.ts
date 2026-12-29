// CU-26: the route of Recibo de sueldo.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const PayslipScreen = lazy(() => import("@features/payslips/PayslipScreen").then((m) => m.PayslipScreen));

export const route: ScreenRoute = {
  id: "payslip",
  path: "/payslip/:id",
  title: "Recibo de sueldo",
  Screen: PayslipScreen,
  parent: "payslips",
};
