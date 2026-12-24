// CU-19 RF-US-17 RF-US-22 RF-US-29
import type { JSX } from "preact";
import { Notice } from "@modules/ui-kit/client/ui/index";
import type { Role } from "@shared/roles/types";
import { canEditRole } from "../canEditRole";

// What a fixed role is: the SuperAdministrador, untouchable; the Administrador, only its permissions, after
// confirming who changes them (RF-US-29), and only by whoever may (RF-US-17).
export const FixedRoleNote = ({ role }: { role: Role }): JSX.Element => {
  if (role.fixed === "superAdmin") {
    return (
      <Notice tone="info" icon="shield-check" isInline>
        Es un rol del sistema: nadie lo puede cambiar ni borrar. Tiene solo lo mínimo para arrancar.
      </Notice>
    );
  }
  return (
    <Notice tone="info" icon="badge-check" isInline>
      {canEditRole(role)
        ? "Es un rol del sistema: no se borra ni se renombra. Al guardar sus permisos te pedimos que confirmes que sos vos."
        : "Es un rol del sistema: no se borra ni se renombra. Sus permisos solo los cambia un SuperAdministrador."}
    </Notice>
  );
};
