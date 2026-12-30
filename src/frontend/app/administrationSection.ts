// CU-02 CU-19 CU-21 RF-CF-16: Administración in the menu: the computer system, used now and then, each part a
// tab with its own permissions (docs/ux/lineamientos.md «Qué va en el menú»). One more part is one more line here.
import type { MenuSection, MenuTab } from "@modules/ui-kit/client/frame/types";
import type { PermissionId } from "@modules/access/shared/types";
import { tabPermissions } from "@shared/admin/tabPermissions";
import { permissions as rolesPermissions } from "@shared/roles/permissions";
import type { MenuOpener } from "./menu";

const tab = (id: string, name: string, permissions: readonly PermissionId[]): MenuTab<MenuOpener> => ({
  id,
  name,
  permissions,
});

export const administrationSection: MenuSection<MenuOpener> = {
  id: "administration",
  name: "Administración",
  icon: "sliders-horizontal",
  key: "D",
  isMore: true,
  tabs: [
    tab("admin", "Parámetros", tabPermissions.params),
    tab("shop-hours", "Horario del local", tabPermissions.hours),
    tab("users", "Usuarios", tabPermissions.users),
    // Any permission of theirs (the SuperAdministrador's included).
    tab(
      "roles",
      "Roles",
      rolesPermissions.map(({ id }) => id),
    ),
    tab("audit", "Actividad", ["audit.manage"]),
    tab("secrets", "Claves de servicios", ["secrets.manage"]),
  ],
};
