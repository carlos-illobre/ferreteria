// CU-16: the route of Reportes.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const ReportsScreen = lazy(() => import("@features/reports/ReportsScreen").then((m) => m.ReportsScreen));

export const route: ScreenRoute = {
  id: "reports",
  path: "/reports",
  title: "Reportes",
  Screen: ReportsScreen,
};
