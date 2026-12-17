// CU-13: the route of Recepción.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const ReceiveScreen = lazy(() => import("@features/receive/ReceiveScreen").then((m) => m.ReceiveScreen));

export const route: ScreenRoute = {
  id: "receive",
  path: "/receive",
  title: "Recepción",
  Screen: ReceiveScreen,
};
