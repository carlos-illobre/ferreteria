// CU-14: the route of Clientes.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const CustomersScreen = lazy(() =>
  import("@features/customers/CustomersScreen").then((m) => m.CustomersScreen),
);

export const route: ScreenRoute = {
  id: "customers",
  path: "/customers",
  title: "Clientes",
  Screen: CustomersScreen,
};
