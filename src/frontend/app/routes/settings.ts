// CU-02: the route of Configuración, with the app's «Salir».
import { h, type JSX } from "preact";
import { lazy } from "preact-iso";
import { useLeave } from "../useLeave";
import type { ScreenRoute } from "./ScreenRoute";

const Settings = lazy(() =>
  import("@features/settings/SettingsScreen").then(
    (m) => (): JSX.Element => h(m.SettingsScreen, { onLeave: useLeave() }),
  ),
);

export const route: ScreenRoute = {
  id: "settings",
  path: "/settings",
  title: "Configuración",
  Screen: Settings,
};
