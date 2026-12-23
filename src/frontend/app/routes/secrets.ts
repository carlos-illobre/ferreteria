// P-23 RF-CF-16: the route of the services' keys.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const SecretsScreen = lazy(() => import("@features/secrets/SecretsScreen").then((m) => m.SecretsScreen));

export const route: ScreenRoute = {
  id: "secrets",
  path: "/secrets",
  title: "Claves de servicios",
  Screen: SecretsScreen,
};
