// CU-14: the route of Cliente.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const CustomerScreen = lazy(() => import("@features/customers/CustomerScreen").then((m) => m.CustomerScreen));

export const route: ScreenRoute = {
  id: "customer",
  path: "/customer/:id",
  title: "Cliente",
  Screen: CustomerScreen,
  parent: "customers",
};
