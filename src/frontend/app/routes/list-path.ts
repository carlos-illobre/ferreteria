// CU-04 RF-LP-21: the route of a sheet that is not imported yet: what it asks.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const SheetPathScreen = lazy(() => import("@features/lists/SheetPathScreen").then((m) => m.SheetPathScreen));

export const route: ScreenRoute = {
  id: "list-path",
  path: "/lists/path/:id",
  title: "Planilla",
  Screen: SheetPathScreen,
  parent: "lists",
};
