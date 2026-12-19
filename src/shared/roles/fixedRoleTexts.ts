// RF-US-17: what Roles and Administración say each fixed role is; their names are the access setup's
// (app/access.ts) and nobody changes either.
import type { FixedRoleKey } from "./types";

export const fixedRoleTexts: Record<FixedRoleKey, string> = {
  superAdmin:
    "Da y quita los roles del sistema, cambia el rol Administrador y quita las cuentas que tienen un rol del sistema.",
  admin: "Administra el sistema: parámetros, correos y roles. No incluye vender ni la caja.",
};
