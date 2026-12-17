// CU-04: the route of Planillas.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const ListsScreen = lazy(() => import("@features/lists/ListsScreen").then((m) => m.ListsScreen));

export const route: ScreenRoute = { id: "lists", path: "/lists", title: "Planillas", Screen: ListsScreen };
