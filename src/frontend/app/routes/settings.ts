// CU-02: the route of Configuración, with the app's «Salir».
import { h, type JSX } from "preact";
import { SettingsScreen } from "@features/settings/SettingsScreen";
import { useLeave } from "../useLeave";
import type { ScreenRoute } from "./ScreenRoute";

const Settings = (): JSX.Element => h(SettingsScreen, { onLeave: useLeave() });

export const route: ScreenRoute = {
  id: "settings",
  path: "/settings",
  title: "Configuración",
  Screen: Settings,
};
