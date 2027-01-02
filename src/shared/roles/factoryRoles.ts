// RF-US-17 RF-US-37 (ADR-0064, permisos.md «Roles de fábrica»): what each role that comes with the installation lets do.
// The Administrador's, which the SuperAdministrador always has too; and the ones of the business, which from then on are
// roles like any other: changed, renamed or deleted, and nothing in the code knows them again.
import type { PermissionId } from "@modules/access/shared/types";

export const administratorPermissions: readonly PermissionId[] = [
  "anomalies.view",
  "anomalies.resolve",
  "anomalies.errors",
  "feedback.manage",
  "params.edit",
  "users.manage",
  "users.roles",
  "users.rolesSelf",
  "roles.manage",
];

// What the SuperAdministrador always has besides the exclusive ones: seeing and making the copies, which may be given to a role but come
// with no other (RF-CF-30).
export const superAdministratorPermissions: readonly PermissionId[] = [
  ...administratorPermissions,
  "backups.view",
  "backups.copy",
  "backups.settings",
];

export interface FactoryRole {
  name: string;
  description: string;
  permissions: readonly PermissionId[];
}

const processes = ["processes.view", "processes.edit", "processes.delete"];
// What both who decides and who keeps the books look at.
const looks = ["invoices.manage", "sales.view", "customers.view", "expenses.manage", "reports.view"];

export const businessRoles: readonly FactoryRole[] = [
  {
    name: "Encargado",
    description:
      "Todo lo de cada día: vender, la caja, la mercadería, los clientes, los costos y los precios.",
    permissions: [
      ...["sell.charge", "products.view", "products.edit", "lists.view", "lists.import"],
      ...["count.save", "receive.save", "orders.manage", ...looks],
      ...["sales.void", "sales.paper", "cash.manage", "customers.edit", "customers.charge"],
      ...["params.business", ...processes],
    ],
  },
  {
    name: "Gerente",
    description: "Mira cómo va el negocio y decide: reportes, costos, porcentajes y recargos.",
    permissions: ["products.view", "lists.view", ...looks, "params.business", ...processes],
  },
  {
    name: "Contador",
    description: "Ve las cuentas del negocio, y revisa y aprueba los recibos de sueldo.",
    permissions: [...looks, "payroll.review"],
  },
  {
    name: "RRHH",
    description: "Los empleados y sus recibos de sueldo.",
    permissions: ["payroll.review", "payroll.manage", "payroll.issue"],
  },
];
