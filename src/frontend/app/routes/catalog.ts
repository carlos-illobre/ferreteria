// CU-06: the route of Productos.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const CatalogScreen = lazy(() => import("@features/catalog/CatalogScreen").then((m) => m.CatalogScreen));

export const route: ScreenRoute = {
  id: "catalog",
  path: "/catalog",
  title: "Productos",
  Screen: CatalogScreen,
};
