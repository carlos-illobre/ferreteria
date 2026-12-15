import { NotReadyScreen } from "../NotReadyScreen";
import type { ScreenRoute } from "./ScreenRoute";

export const route: ScreenRoute = {
  id: "customers",
  path: "/customers",
  title: "Clientes",
  Screen: NotReadyScreen,
};
