// CU-10: the route of Ventas del día y caja.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const SalesScreen = lazy(() => import("@features/sales/SalesScreen").then((m) => m.SalesScreen));

export const route: ScreenRoute = {
  id: "sales",
  path: "/sales",
  title: "Ventas del día y caja",
  Screen: SalesScreen,
};
