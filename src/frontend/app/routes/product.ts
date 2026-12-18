// CU-06: the route of Producto.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const ProductScreen = lazy(() => import("@features/product/ProductScreen").then((m) => m.ProductScreen));

export const route: ScreenRoute = {
  id: "product",
  path: "/product/:id",
  title: "Producto",
  Screen: ProductScreen,
  parent: "catalog",
};
