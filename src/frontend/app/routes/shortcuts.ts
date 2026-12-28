// CU-24 (P-25): the route of «Atajos de teclado», opened from Configuración. The menu says which screens the person can
// open (RF-TE-27).
import { h, type JSX } from "preact";
import { lazy } from "preact-iso";
import { canOpenPlace } from "../canOpenPlace";
import type { ScreenRoute } from "./ScreenRoute";

const ShortcutsScreen = lazy(() =>
  import("@features/shortcuts/ShortcutsScreen").then(
    (m) => (): JSX.Element | null => h(m.ShortcutsScreen, { canOpenPlace }),
  ),
);

export const route: ScreenRoute = {
  id: "shortcuts",
  path: "/shortcuts",
  title: "Atajos de teclado",
  Screen: ShortcutsScreen,
  parent: "settings",
};
