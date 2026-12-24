// CU-22 RF-PN-01: the route of Procesos; the editor loads apart, when a diagram opens (RF-PN-21).
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const ProcessesScreen = lazy(() =>
  import("@features/processes/ProcessesScreen").then((m) => m.ProcessesScreen),
);

export const route: ScreenRoute = {
  id: "processes",
  path: "/processes",
  title: "Procesos",
  Screen: ProcessesScreen,
};
