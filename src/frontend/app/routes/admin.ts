// CU-02: the route of Administración.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const AdminScreen = lazy(() => import("@features/admin/AdminScreen").then((m) => m.AdminScreen));

export const route: ScreenRoute = {
  id: "admin",
  path: "/admin",
  title: "Administración",
  Screen: AdminScreen,
};
