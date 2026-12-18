// CU-02: the route of Configuración.
import { SettingsScreen } from "@features/settings/SettingsScreen";
import type { ScreenRoute } from "./ScreenRoute";

export const route: ScreenRoute = {
  id: "settings",
  path: "/settings",
  title: "Configuración",
  Screen: SettingsScreen,
};
