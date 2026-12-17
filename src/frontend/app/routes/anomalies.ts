// CU-03: the route of Anomalías.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const AnomaliesScreen = lazy(() =>
  import("@features/anomalies/AnomaliesScreen").then((m) => m.AnomaliesScreen),
);

export const route: ScreenRoute = {
  id: "anomalies",
  path: "/anomalies",
  title: "Anomalías",
  Screen: AnomaliesScreen,
};
