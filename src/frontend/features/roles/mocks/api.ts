// CU-19: the mock backend of Roles (ADR-0046), answered in memory for pnpm dev, the previews, the visual tests and
// the store's tests. «Depósito» is changed by someone else the first time it is saved or deleted (RF-US-27).
import { mockConfirm } from "@lib/dev/mockConfirm";
import { mockDelay } from "@lib/dev/mockDelay";
import { canDo } from "@domain/Access/canDo";
import { isFixedRole } from "@domain/RoleGiving/isFixedRole";
import { authorizedUsers } from "@domain/mocks/authorizedUsers";
import { mockRoles, mockUserRoles, peopleWith } from "@domain/mocks/roles";
import type { AuthorizedUser } from "@shared/admin/types";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import type {
  GrantAsk,
  Granters,
  Role,
  RoleEdit,
  RoleSaved,
  RolesData,
  UserRole,
  UserRoles,
} from "@shared/roles/types";

// ADR-0047 §2: a common role someone with Administrador has is marked, as the server does.
const isHeldByAdmin = (role: Omit<Role, "people">): boolean =>
  !role.fixed &&
  Object.values(mockUserRoles).some((roles) => roles.includes("admin") && roles.includes(role.id));

const withPeople = (role: Omit<Role, "people">): Role => ({
  ...role,
  people: peopleWith(role.id),
  ...(isHeldByAdmin(role) ? { isHeldByAdmin: true as const } : {}),
});

let isOtherEditDone = false;

// Someone else adds «Facturas de proveedores» to «Depósito» while the screen has it open.
const otherEdit = (): void => {
  const deposit = mockRoles.find((role) => role.id === "deposito");
  if (isOtherEditDone || !deposit) return;
  isOtherEditDone = true;
  deposit.description = "Recibir mercadería y sus facturas, contar stock y armar pedidos.";
  deposit.permissions = [...deposit.permissions, "invoices.manage"];
  deposit.version += 1;
};

const current = (id: string | null): Omit<Role, "people"> | undefined =>
  mockRoles.find((role) => role.id === id);

const idOf = (name: string): string =>
  `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${mockRoles.length + 1}`;

const rolesOf = (email: string): string[] => (mockUserRoles[email] ??= []);

// ADR-0047 §3: the people, only for whoever sees them in Administración, as the server does.
const people = (): AuthorizedUser[] =>
  authorizedUsers.map((user) => ({ ...user, roles: [...rolesOf(user.email)] }));

export const getRolesData = async (): Promise<RolesData> => ({
  roles: mockRoles.map(withPeople),
  ...(canDo("users.manage", "users.roles", "users.rolesSelf", ...permissionCatalog.exclusive)
    ? { users: people() }
    : {}),
});

// RF-US-29: a fixed role asks to confirm who acts.
export const giveRole: (change: UserRole, key: string) => Promise<UserRoles> = async ({ email, roleId }) => {
  if (isFixedRole(roleId)) await mockConfirm();
  mockUserRoles[email] = [...new Set([...rolesOf(email), roleId])];
  return { roles: [...rolesOf(email)] };
};

export const takeRole: (change: UserRole, key: string) => Promise<UserRoles> = async ({ email, roleId }) => {
  if (isFixedRole(roleId)) await mockConfirm();
  mockUserRoles[email] = rolesOf(email).filter((id) => id !== roleId);
  return { roles: [...rolesOf(email)] };
};

export const saveRole: (edit: RoleEdit, key: string) => Promise<RoleSaved> = async (edit) => {
  if (edit.id === "deposito") otherEdit();
  const role = current(edit.id);
  if (edit.id && (!role || role.version !== edit.version))
    return mockDelay(500, { isChanged: true, role: role ? withPeople(role) : null });
  const saved = { ...role, ...edit, id: edit.id ?? idOf(edit.name), version: edit.version + 1 };
  if (role) Object.assign(role, saved);
  else mockRoles.push(saved);
  return mockDelay(500, { isChanged: false, role: withPeople(saved) });
};

// RF-US-25: whoever had it loses it.
export const deleteRole: (sent: Role, key: string) => Promise<RoleSaved> = async ({ id, version }) => {
  if (id === "deposito") otherEdit();
  const role = current(id);
  if (!role || role.version !== version)
    return mockDelay(500, { isChanged: true, role: role ? withPeople(role) : null });
  mockRoles.splice(mockRoles.indexOf(role), 1);
  Object.values(mockUserRoles).forEach((roles) => roles.includes(id) && roles.splice(roles.indexOf(id), 1));
  return mockDelay(400, { isChanged: false, role: withPeople(role) });
};

// RF-US-28 RF-US-23: the roles that have the permission, and two invented people who can give them.
export const getGranters = async ({ permission }: GrantAsk): Promise<Granters> =>
  mockDelay(300, {
    roles: permission
      ? mockRoles.filter((role) => role.permissions.includes(permission)).map(({ name }) => name)
      : [],
    people: ["Ana Pérez", "Juan Gómez"],
  });
