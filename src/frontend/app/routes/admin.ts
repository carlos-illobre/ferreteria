// CU-02: the route of Administración, with the part «Copias de seguridad» of CU-20 handed in (ADR-0008: a
// feature never imports another, the app puts them together).
import { h } from "preact";
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const AdminScreen = lazy(() =>
  Promise.all([import("@features/admin/AdminScreen"), import("@features/backup/components/BackupPart")]).then(
    ([{ AdminScreen: Screen }, { BackupPart }]) =>
      () =>
        h(Screen, { backups: h(BackupPart, null) }),
  ),
);

export const route: ScreenRoute = {
  id: "admin",
  path: "/admin",
  title: "Administración",
  Screen: AdminScreen,
};
