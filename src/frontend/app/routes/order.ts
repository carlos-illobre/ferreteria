import { NotReadyScreen } from "../NotReadyScreen";
import type { ScreenRoute } from "./ScreenRoute";

export const route: ScreenRoute = {
  id: "order",
  path: "/order/:id",
  title: "Pedido",
  Screen: NotReadyScreen,
};
