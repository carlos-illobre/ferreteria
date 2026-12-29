// CU-27: the route of a supplier's sheet.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const SheetScreen = lazy(() => import("@features/lists/SheetScreen").then((m) => m.SheetScreen));

export const route: ScreenRoute = {
  id: "list-sheet",
  path: "/lists/sheet/:id",
  title: "Planilla",
  Screen: SheetScreen,
  parent: "lists",
};
