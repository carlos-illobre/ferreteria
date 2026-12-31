// The permission of «Qué puede hacer» (CU-19 RF-US-38, permisos.md): looking at everything one person can and cannot do. Apart
// from Administración's own file, which the menu loads with the first screen.
import type { PermissionDeclaration } from "@modules/access/shared/types";

export const permissions: PermissionDeclaration[] = [
  {
    id: "users.access",
    group: "Administración",
    name: "Ver qué puede hacer cada persona",
    explanation:
      "Elegir a una persona en Usuarios y ver sus roles, todo lo que puede hacer, lo que no, y qué rol le da cada cosa.",
    needs: [],
    exclusive: true,
    confirm: true,
  },
];
