// CU-26: the route of Lo que falta completar.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const MissingScreen = lazy(() => import("@features/payslips/MissingScreen").then((m) => m.MissingScreen));

export const route: ScreenRoute = {
  id: "pay-missing",
  path: "/pay-missing",
  title: "Lo que falta completar",
  Screen: MissingScreen,
  parent: "employees",
};
