import { NotReadyScreen } from "../NotReadyScreen";
import type { ScreenRoute } from "./ScreenRoute";

export const route: ScreenRoute = {
  id: "invoices",
  path: "/invoices",
  title: "Facturas",
  Screen: NotReadyScreen,
};
