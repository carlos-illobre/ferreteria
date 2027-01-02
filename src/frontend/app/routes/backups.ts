// CU-20 P-31: the route of Copias de seguridad.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const BackupsScreen = lazy(() => import("@features/backup/BackupsScreen").then((m) => m.BackupsScreen));

export const route: ScreenRoute = {
  id: "backups",
  path: "/backups",
  title: "Copias de seguridad",
  Screen: BackupsScreen,
};
