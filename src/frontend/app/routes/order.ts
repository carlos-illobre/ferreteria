// CU-12: the route of Pedido.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const OrderScreen = lazy(() => import("@features/orders/OrderScreen").then((m) => m.OrderScreen));

export const route: ScreenRoute = {
  id: "order",
  path: "/order/:id",
  title: "Pedido",
  Screen: OrderScreen,
  parent: "orders",
};
