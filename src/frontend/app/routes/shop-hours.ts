// CU-02 RF-CF-04: the route of the shop's hours.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const ShopHoursScreen = lazy(() => import("@features/admin/ShopHoursScreen").then((m) => m.ShopHoursScreen));

export const route: ScreenRoute = {
  id: "shop-hours",
  path: "/shop-hours",
  title: "Horario del local",
  Screen: ShopHoursScreen,
};
