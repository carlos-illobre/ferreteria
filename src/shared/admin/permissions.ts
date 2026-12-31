// Permissions of Administración (CU-01, CU-02, CU-19, RF-US-15, RF-US-17, RF-US-18, permisos.md); the
// exclusive ones belong only to the SuperAdministrador.
import type { PermissionDeclaration } from "@modules/access/shared/types";

export const permissions: PermissionDeclaration[] = [
  {
    id: "params.business",
    group: "Administración",
    name: "Parámetros del negocio",
    explanation:
      "Cambiar los porcentajes, los recargos, los números de ventas, stock, compras y avisos, las categorías de costos fijos y el horario del local.",
    needs: [],
  },
  {
    id: "params.edit",
    group: "Administración",
    name: "Parámetros del sistema",
    explanation: "Cambiar los parámetros de los procesos y los datos públicos.",
    needs: [],
  },
  {
    id: "users.manage",
    group: "Administración",
    name: "Autorizar correos",
    explanation:
      "Agregar correos que pueden entrar y quitar los de quienes no administran personas ni roles.",
    needs: [],
    guarded: true,
  },
  {
    id: "users.roles",
    group: "Administración",
    name: "Dar roles",
    explanation:
      "Dar y quitar a otras personas cualquier rol, también los que uno no tiene, menos los que administran personas o roles.",
    needs: [],
    guarded: true,
  },
  {
    id: "users.rolesSelf",
    group: "Administración",
    name: "Darse roles",
    explanation: "Darse y quitarse a uno mismo cualquier rol menos los que administran personas o roles.",
    needs: [],
    guarded: true,
  },
  {
    id: "fixed.giveAdmin",
    group: "Administración",
    name: "Dar o quitar Administrador",
    explanation:
      "Dar o quitar el rol Administrador, y cualquiera que administre personas o roles, también a uno mismo.",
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
      "Quitar el correo de alguien que tiene Administrador, SuperAdministrador u otro rol que administra personas o roles (nunca el propio).",
    needs: [],
    exclusive: true,
    confirm: true,
  },
];
