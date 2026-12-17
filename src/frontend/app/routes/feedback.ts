// CU-17: the route of Sugerencias.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const FeedbackScreen = lazy(() => import("@features/feedback/FeedbackScreen").then((m) => m.FeedbackScreen));

export const route: ScreenRoute = {
  id: "feedback",
  path: "/feedback",
  title: "Sugerencias",
  Screen: FeedbackScreen,
};
