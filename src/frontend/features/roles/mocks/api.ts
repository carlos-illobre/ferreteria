// CU-19: the mock backend of Roles (ADR-0046), answered in memory for pnpm dev, the previews, the visual tests and
// the store's tests. «Depósito» is changed by someone else the first time it is saved or deleted (RF-US-27).
import { mockDelay } from "@lib/dev/mockDelay";
import { mockRoles, mockUserRoles, peopleWith } from "@domain/mocks/roles";
import type { GrantAsk, Granters, Role, RoleEdit, RoleSaved, RolesData } from "@shared/roles/types";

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

export const getRolesData = async (): Promise<RolesData> => ({ roles: mockRoles.map(withPeople) });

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
