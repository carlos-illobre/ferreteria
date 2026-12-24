// P-21 CU-21: the route of Actividad.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const AuditScreen = lazy(() => import("@features/audit/AuditScreen").then((m) => m.AuditScreen));

export const route: ScreenRoute = {
  id: "audit",
  path: "/audit",
  title: "Actividad",
  Screen: AuditScreen,
};
