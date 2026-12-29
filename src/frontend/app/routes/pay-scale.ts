// CU-26: the route of Escala.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const ScaleScreen = lazy(() => import("@features/payslips/ScaleScreen").then((m) => m.ScaleScreen));

export const route: ScreenRoute = {
  id: "pay-scale",
  path: "/pay-scale",
  title: "Escala",
  Screen: ScaleScreen,
};
