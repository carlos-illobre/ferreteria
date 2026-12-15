import { NotReadyScreen } from "../NotReadyScreen";
import type { ScreenRoute } from "./ScreenRoute";

export const route: ScreenRoute = {
  id: "expenses",
  path: "/expenses",
  title: "Costos fijos",
  Screen: NotReadyScreen,
};
