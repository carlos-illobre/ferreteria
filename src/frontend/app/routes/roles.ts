// CU-19: the route of Roles.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const RolesScreen = lazy(() => import("@features/roles/RolesScreen").then((m) => m.RolesScreen));

export const route: ScreenRoute = {
  id: "roles",
  path: "/roles",
  title: "Roles",
  Screen: RolesScreen,
};
