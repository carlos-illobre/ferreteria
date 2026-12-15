import { NotReadyScreen } from "../NotReadyScreen";
import type { ScreenRoute } from "./ScreenRoute";

export const route: ScreenRoute = {
  id: "sales",
  path: "/sales",
  title: "Ventas del día y caja",
  Screen: NotReadyScreen,
};
