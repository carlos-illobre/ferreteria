// Permissions of Roles (CU-19, RF-US-15 to RF-US-17, permisos.md).
import type { PermissionDeclaration } from "@modules/access/shared/types";

export const permissions: PermissionDeclaration[] = [
  {
    id: "roles.manage",
    group: "Roles",
    name: "Roles",
    explanation:
      "Crear roles; renombrar, borrar y sumar o sacar permisos a cualquiera menos Administrador y SuperAdministrador. Para sumar uno que no se tiene hacen falta también «Dar roles» y «Darse roles».",
    needs: [],
  },
  {
    id: "fixed.editAdmin",
    group: "Roles",
    name: "Cambiar el rol Administrador",
    explanation: "Sumarle o sacarle permisos al rol Administrador (nunca uno exclusivo).",
    needs: [],
    exclusive: true,
    confirm: true,
  },
];
