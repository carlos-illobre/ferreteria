// CU-01 CU-19: the route of who may sign in.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const UsersScreen = lazy(() => import("@features/admin/UsersScreen").then((m) => m.UsersScreen));

export const route: ScreenRoute = {
  id: "users",
  path: "/users",
  title: "Usuarios",
  Screen: UsersScreen,
};
