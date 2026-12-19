// CU-19: invented roles and who has each, shared by the mocks of Roles and Administración, so a role made in one
// shows in the other while the page is open. Invented data (ADR-0047 §6): the first account has the two fixed roles
// and one with the whole business; the others, smaller ones.
import type { Role } from "@shared/roles/types";

const business = [
  "sell.charge",
  "products.view",
  "products.edit",
  "lists.import",
  "count.save",
  "receive.save",
  "orders.manage",
  "invoices.manage",
  "sales.view",
  "sales.void",
  "sales.paper",
  "cash.manage",
  "customers.view",
  "customers.edit",
  "customers.charge",
  "expenses.manage",
  "reports.view",
  "anomalies.view",
  "anomalies.resolve",
  "feedback.manage",
];

// Without people: they are counted from mockUserRoles.
export const mockRoles: Omit<Role, "people">[] = [
  {
    id: "super-admin",
    name: "SuperAdministrador",
    desc: "Da y quita los roles del sistema, cambia el rol Administrador y quita las cuentas que tienen un rol del sistema.",
    permissions: [
      "fixed.rolesOfAdmin",
      "fixed.giveAdmin",
      "fixed.giveSuperAdmin",
      "fixed.removeAccount",
      "fixed.editAdmin",
    ],
    version: 1,
    fixed: "superAdmin",
  },
  {
    id: "admin",
    name: "Administrador",
    desc: "Administra el sistema: parámetros, correos y roles. No incluye vender ni la caja.",
    permissions: ["params.edit", "users.manage", "users.roles", "users.rolesSelf", "roles.manage"],
    version: 1,
    fixed: "admin",
  },
  {
    id: "encargado",
    name: "Encargado",
    desc: "Todo el negocio: vender, caja, mercadería, clientes y reportes.",
    permissions: business,
    version: 1,
  },
  {
    id: "mostrador",
    name: "Mostrador",
    desc: "Vender, cobrar cuentas y abrir y cerrar la caja.",
    permissions: [
      "sell.charge",
      "products.view",
      "customers.view",
      "customers.charge",
      "sales.view",
      "cash.manage",
    ],
    version: 1,
  },
  {
    id: "deposito",
    name: "Depósito",
    desc: "Recibir mercadería, contar stock y armar pedidos.",
    permissions: ["products.view", "products.edit", "count.save", "receive.save", "orders.manage"],
    version: 1,
  },
];

// The roles of each authorized account (features/admin/mocks/authorizedUsers.ts), by email.
export const mockUserRoles: Record<string, string[]> = {
  "usuario1@ejemplo.com": ["super-admin", "admin", "encargado"],
  "usuario2@ejemplo.com": ["mostrador"],
  "usuario3@ejemplo.com": ["deposito", "mostrador"],
};

export const peopleWith = (roleId: string): number =>
  Object.values(mockUserRoles).filter((roles) => roles.includes(roleId)).length;
