// Permissions of Administración (CU-01, CU-02, CU-19, RF-US-15, RF-US-17, RF-US-18, permisos.md); the
// exclusive ones belong only to the SuperAdministrador.
import type { PermissionDeclaration } from "@modules/access/shared/types";

export const permissions: PermissionDeclaration[] = [
  {
    id: "params.edit",
    group: "Administración",
    name: "Parámetros",
    explanation: "Cambiar los parámetros de todos y las categorías de costos fijos.",
    needs: [],
  },
  {
    id: "users.manage",
    group: "Administración",
    name: "Autorizar correos",
    explanation: "Agregar correos que pueden entrar y quitar los de quienes no tienen un rol fijo.",
    needs: [],
  },
  {
    id: "users.roles",
    group: "Administración",
    name: "Dar roles",
    explanation: "Dar y quitar los roles que no son fijos a otras personas que no tienen Administrador.",
    needs: [],
  },
  {
    id: "users.rolesSelf",
    group: "Administración",
    name: "Darse roles",
    explanation: "Darse y quitarse a uno mismo los roles que no son fijos.",
    needs: [],
  },
  {
    id: "fixed.rolesOfAdmin",
    group: "Administración",
    name: "Roles de un Administrador",
    explanation:
      "Dar y quitar los roles que no son fijos a otra persona que tiene Administrador, y cambiar o borrar un rol que no es fijo si lo tiene alguien con Administrador.",
    needs: [],
    exclusive: true,
    confirm: true,
  },
  {
    id: "fixed.giveAdmin",
    group: "Administración",
    name: "Dar o quitar Administrador",
    explanation: "Dar o quitar el rol Administrador a cualquier persona, también a uno mismo.",
    needs: [],
    exclusive: true,
    confirm: true,
  },
  {
    id: "fixed.giveSuperAdmin",
    group: "Administración",
    name: "Dar o quitar SuperAdministrador",
    explanation: "Dar el rol SuperAdministrador a otra persona, o quitárselo; nunca a uno mismo.",
    needs: [],
    exclusive: true,
    confirm: true,
  },
  {
    id: "fixed.removeAccount",
    group: "Administración",
    name: "Quitar cuentas con rol fijo",
    explanation:
      "Quitar el correo de alguien que tiene Administrador o SuperAdministrador (nunca el propio).",
    needs: [],
    exclusive: true,
    confirm: true,
  },
];
