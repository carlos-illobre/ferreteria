// CU-02: the route of Parámetros.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const ParamsScreen = lazy(() => import("@features/admin/ParamsScreen").then((m) => m.ParamsScreen));

export const route: ScreenRoute = {
  id: "admin",
  path: "/admin",
  title: "Parámetros",
  Screen: ParamsScreen,
};
