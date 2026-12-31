// RF-US-17: what Roles and Administración say each fixed role is; their names are the access setup's
// (app/access.ts) and nobody changes either.
import type { FixedRoleKey } from "./types";

export const fixedRoleTexts: Record<FixedRoleKey, string> = {
  superAdmin:
    "Todo lo del Administrador y, además, el sistema por dentro: las claves de servicios, las copias, la actividad y quién es Administrador.",
  admin:
    "Administra el sistema: las cuentas, los roles, las anomalías y las sugerencias. No incluye vender, la caja ni los sueldos.",
};
