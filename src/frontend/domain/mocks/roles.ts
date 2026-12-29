// CU-19: invented roles and who has each, shared by the mocks of Roles and Administración, so a role made in one
// shows in the other while the page is open. Invented data (ADR-0047 §6): the first account has the two fixed roles
// and one with the whole business; the others, smaller ones.
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";
import { fixedRoleTexts } from "@shared/roles/fixedRoleTexts";
import type { Role } from "@shared/roles/types";

const business = [
  "sell.charge",
  "products.view",
  "products.edit",
  "lists.view",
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
  "processes.view",
  "processes.edit",
  "processes.delete",
];

// Without people: they are counted from mockUserRoles.
export const mockRoles: Omit<Role, "people">[] = [
  {
    id: "superAdmin",
    name: "SuperAdministrador",
    description: fixedRoleTexts.superAdmin,
    permissions: [
      "fixed.rolesOfAdmin",
      "fixed.giveAdmin",
      "fixed.giveSuperAdmin",
      "fixed.removeAccount",
      "backups.manage",
      "secrets.manage",
      "anomalies.security",
      "audit.manage",
      "fixed.editAdmin",
    ],
    version: 1,
    fixed: "superAdmin",
  },
  {
    id: "admin",
    name: "Administrador",
    description: fixedRoleTexts.admin,
    permissions: [
      "params.edit",
      "users.manage",
      "users.roles",
      "users.rolesSelf",
      "roles.manage",
      "anomalies.errors",
    ],
    version: 1,
    fixed: "admin",
  },
  {
    id: "encargado",
    name: "Encargado",
    description: "Todo el negocio: vender, caja, mercadería, clientes y reportes.",
    permissions: business,
    version: 1,
  },
  {
    id: "mostrador",
    name: "Mostrador",
    description: "Vender, cobrar cuentas y abrir y cerrar la caja.",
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
    description: "Recibir mercadería, contar stock y armar pedidos.",
    permissions: ["products.view", "products.edit", "count.save", "receive.save", "orders.manage"],
    version: 1,
  },
];

// The sample account's roles. A visual test may start it with others (this tab's «mock-roles», a JSON list) to see
// what a smaller account sees (ADR-0047 §2: what it may not give, the roles it may not change).
const sampleRoles = (): string[] => {
  const kept = sessionValue.read("mock-roles");
  return kept ? (JSON.parse(kept) as string[]) : ["superAdmin", "admin", "encargado"];
};

// The roles of each authorized account (features/admin/mocks/authorizedUsers.ts), by email.
export const mockUserRoles: Record<string, string[]> = {
  "usuario1@ejemplo.com": sampleRoles(),
  "usuario2@ejemplo.com": ["mostrador"],
  "usuario3@ejemplo.com": ["deposito", "mostrador"],
};

export const peopleWith = (roleId: string): number =>
  Object.values(mockUserRoles).filter((roles) => roles.includes(roleId)).length;

const permissionsOfRoles = (email: string): string[] => {
  const held = mockRoles.filter(({ id }) => mockUserRoles[email]?.includes(id));
  return [...new Set(held.flatMap(({ permissions }) => permissions))];
};

// The sample account's permissions, when a visual test starts it with some that no invented role has alone (this
// tab's «mock-permissions», a JSON list): «Ver anomalías» without «Resolver anomalías» (RF-AN-04).
const samplePermissions = (email: string): string[] | null => {
  const kept = email === "usuario1@ejemplo.com" ? sessionValue.read("mock-permissions") : null;
  return kept ? (JSON.parse(kept) as string[]) : null;
};

// The signed-in sample's: with the salaries, which no role of the sample has (RF-RS-45), unless a test says exactly which.
export const signedInPermissions = (): string[] => {
  const email = "usuario1@ejemplo.com";
  return samplePermissions(email) ?? [...permissionsOfRoles(email), ...permissionCatalog.reserved];
};

// ADR-0047 §2: what an account may do, the permissions of its roles.
export const mockPermissionsOf = (email: string): string[] =>
  samplePermissions(email) ?? permissionsOfRoles(email);
