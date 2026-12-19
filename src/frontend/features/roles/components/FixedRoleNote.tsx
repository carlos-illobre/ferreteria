// CU-19 RF-US-17 RF-US-29
import type { JSX } from "preact";
import { Notice } from "@lib/ui/index";
import type { Role } from "@shared/roles/types";

// What a fixed role is: the SuperAdministrador, untouchable; the Administrador, only its permissions, after
// confirming who changes them (RF-US-29).
export const FixedRoleNote = ({ role }: { role: Role }): JSX.Element =>
  role.fixed === "superAdmin" ? (
    <Notice tone="info" icon="shield-check" isInline>
      Es un rol del sistema: nadie lo puede cambiar ni borrar. Tiene solo lo mínimo para arrancar.
    </Notice>
  ) : (
    <Notice tone="info" icon="badge-check" isInline>
      Es un rol del sistema: no se borra ni se renombra. Al guardar sus permisos te pedimos que confirmes que
      sos vos.
    </Notice>
  );
