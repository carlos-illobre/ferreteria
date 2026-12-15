import { NotReadyScreen } from "../NotReadyScreen";
import type { ScreenRoute } from "./ScreenRoute";

export const route: ScreenRoute = {
  id: "customer",
  path: "/customer/:id",
  title: "Cliente",
  Screen: NotReadyScreen,
};
