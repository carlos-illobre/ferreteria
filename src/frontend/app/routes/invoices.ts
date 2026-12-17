// CU-15: the route of Facturas.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const InvoicesScreen = lazy(() => import("@features/invoices/InvoicesScreen").then((m) => m.InvoicesScreen));

export const route: ScreenRoute = {
  id: "invoices",
  path: "/invoices",
  title: "Facturas",
  Screen: InvoicesScreen,
};
