// CU-04: the route of Historial de precios.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const PriceHistoryScreen = lazy(() =>
  import("@features/price-history/PriceHistoryScreen").then((m) => m.PriceHistoryScreen),
);

export const route: ScreenRoute = {
  id: "price-history",
  path: "/price-history",
  title: "Historial de precios",
  Screen: PriceHistoryScreen,
};
