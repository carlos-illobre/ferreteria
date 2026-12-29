// CU-26: the route of Comercio.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const BusinessScreen = lazy(() => import("@features/payslips/BusinessScreen").then((m) => m.BusinessScreen));

export const route: ScreenRoute = {
  id: "business",
  path: "/business",
  title: "Comercio",
  Screen: BusinessScreen,
};
