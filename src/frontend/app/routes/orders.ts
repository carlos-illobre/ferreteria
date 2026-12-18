// CU-12: the route of Pedidos.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const OrdersScreen = lazy(() => import("@features/orders/OrdersScreen").then((m) => m.OrdersScreen));

export const route: ScreenRoute = {
  id: "orders",
  path: "/orders",
  title: "Pedidos",
  Screen: OrdersScreen,
};
