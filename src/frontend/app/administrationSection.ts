// CU-02 CU-03 CU-19 CU-20 CU-21 RF-CF-16: Administración in the menu: what came out wrong, with how many wait in the menu too, and
// the computer system, used now and then; each part a tab with its own permissions (docs/ux/lineamientos.md «Qué va en el menú»). One more part is one more line here.
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import type { MenuSection, MenuTab } from "@modules/ui-kit/client/frame/types";
import type { PermissionId } from "@modules/access/shared/types";
import { tabPermissions } from "@shared/admin/tabPermissions";
import { anomalySeers } from "@shared/anomalies/anomalySeers";
import { permissions as rolesPermissions } from "@shared/roles/permissions";
import type { MenuOpener } from "./menu";

const tab = (id: string, name: string, permissions: readonly PermissionId[]): MenuTab<MenuOpener> => ({
  id,
  name,
  permissions,
});

// Read while rendering, so the badge follows it; none when nothing is open. Only of the kinds the person sees (RF-AN-04).
const openAnomalies = (): number | undefined => openAnomalyCount.value || undefined;

export const administrationSection: MenuSection<MenuOpener> = {
  id: "administration",
  name: "Administración",
  icon: "sliders-horizontal",
  key: "D",
  isMore: true,
  get count(): number | undefined {
    return openAnomalies();
  },
  tabs: [
    {
      // First: the only one that waits for somebody.
      id: "anomalies",
      name: "Anomalías",
      permissions: anomalySeers,
      get count(): number | undefined {
        return openAnomalies();
      },
    },
    tab("admin", "Parámetros", tabPermissions.params),
    tab("users", "Usuarios", tabPermissions.users),
    // Any permission of theirs (the SuperAdministrador's included).
    tab(
      "roles",
      "Roles",
      rolesPermissions.map(({ id }) => id),
    ),
    tab("audit", "Actividad", ["audit.manage"]),
    tab("backups", "Copias de seguridad", ["backups.view"]),
    tab("secrets", "Claves de servicios", ["secrets.manage"]),
  ],
};
