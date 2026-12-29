// CU-26: the route of Recibos de sueldo.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const PayslipsScreen = lazy(() => import("@features/payslips/PayslipsScreen").then((m) => m.PayslipsScreen));

export const route: ScreenRoute = {
  id: "payslips",
  path: "/payslips",
  title: "Recibos de sueldo",
  Screen: PayslipsScreen,
};
