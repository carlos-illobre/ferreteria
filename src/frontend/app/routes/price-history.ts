import { NotReadyScreen } from "../NotReadyScreen";
import type { ScreenRoute } from "./ScreenRoute";

export const route: ScreenRoute = {
  id: "price-history",
  path: "/price-history",
  title: "Historial de precios",
  Screen: NotReadyScreen,
};
