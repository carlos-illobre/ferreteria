// CU-02 RF-US-22: what is typed in the search of Parámetros and lives somewhere else in Administración: another tab.
// Only for who may open it.
import { canDo } from "@domain/Access/canDo";
import type { PermissionId } from "@modules/access/shared/types";
import type { IconName } from "@modules/ui-kit/client/ui/index";
import { tabPermissions } from "@shared/admin/tabPermissions";
import { anomalySeers } from "@shared/anomalies/anomalySeers";
import { permissions as rolesPermissions } from "@shared/roles/permissions";
import { isFound } from "./paramSearch";

export interface OtherPlace {
  name: string;
  detail: string;
  icon: IconName;
  path: string;
}

interface Found extends OtherPlace {
  words: string;
  permissions: readonly PermissionId[];
}

const inTab = "En otra pestaña de Administración";

const places: Found[] = [
  {
    ...{ name: "Copias de seguridad", detail: inTab, icon: "archive", path: "/backups" },
    ...{ words: "backup respaldo resguardo Google Drive restaurar", permissions: ["backups.view"] },
  },
  {
    ...{ name: "Anomalías", detail: inTab, icon: "triangle-alert", path: "/anomalies" },
    ...{ words: "pendientes revisar", permissions: anomalySeers },
  },
  {
    ...{ name: "Usuarios", detail: inTab, icon: "users", path: "/users" },
    ...{ words: "personas cuentas acceso autorizar correos", permissions: tabPermissions.users },
  },
  {
    ...{ name: "Roles", detail: inTab, icon: "key-round", path: "/roles" },
    ...{ words: "permisos", permissions: rolesPermissions.map(({ id }) => id) },
  },
  {
    ...{ name: "Actividad", detail: inTab, icon: "history", path: "/audit" },
    ...{ words: "auditoría registro quién cambió años que se guarda", permissions: ["audit.manage"] },
  },
  {
    ...{ name: "Claves de servicios", detail: inTab, icon: "key-round", path: "/secrets" },
    ...{
      words: "contraseñas Gmail GitHub API modelo inteligencia artificial Gemini Claude",
      permissions: ["secrets.manage"],
    },
  },
];

// One or two letters start half of the words.
const leastTyped = 3;

export const otherPlaces = (query: string): OtherPlace[] =>
  query.trim().length < leastTyped
    ? []
    : places
        .filter(({ name, words, permissions }) => isFound(`${name} ${words}`, query) && canDo(...permissions))
        .map(({ name, detail, icon, path }) => ({ name, detail, icon, path }));
