import { NotReadyScreen } from "../NotReadyScreen";
import type { ScreenRoute } from "./ScreenRoute";

export const route: ScreenRoute = {
  id: "count",
  path: "/count",
  title: "Inventario",
  Screen: NotReadyScreen,
};
