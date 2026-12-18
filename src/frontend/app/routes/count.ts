// CU-11: the route of Inventario.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const CountScreen = lazy(() => import("@features/count/CountScreen").then((m) => m.CountScreen));

export const route: ScreenRoute = { id: "count", path: "/count", title: "Inventario", Screen: CountScreen };
