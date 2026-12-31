// CU-02 RF-US-22: what is typed in the search of Parámetros and lives somewhere else in Administración: another tab, or the card beside.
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
  // Null: on this screen, in the card with the copies and the activity.
  path: string | null;
}

interface Found extends OtherPlace {
  words: string;
  permissions: readonly PermissionId[];
}

const inTab = "En otra pestaña de Administración";

const places: Found[] = [
  {
    ...{ name: "Horario del local", detail: inTab, icon: "clock", path: "/shop-hours" },
    ...{ words: "días horas atención abre cierra apertura cierre", permissions: tabPermissions.hours },
  },
  {
    ...{ name: "Copias de seguridad", detail: "En esta pantalla, aparte de los parámetros", path: null },
    ...{ icon: "archive", words: "backup respaldo Drive", permissions: ["backups.manage"] },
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
    ...{ words: "auditoría registro quién cambió", permissions: ["audit.manage"] },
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
