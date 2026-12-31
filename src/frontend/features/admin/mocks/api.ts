// The mock backend (ADR-0046): what api.ts exports, answered in memory for pnpm dev, the previews, the visual
// tests and the stores' tests.
import { mockConfirm } from "@lib/dev/mockConfirm";
import { mockDelay } from "@lib/dev/mockDelay";
import { canDo } from "@domain/Access/canDo";
import { paramPermissionOf } from "@shared/admin/paramPermissions";
import { paramCatalog } from "@shared/admin/paramCatalog";
import { guardedMark } from "@domain/mocks/guardedMark";
import { mockRoles, mockUserRoles } from "@domain/mocks/roles";
import { confirmNoteOf } from "@domain/RoleGiving/confirmNoteOf";
import type { AdminParts, AuthorizedUser, ParamId, ParamValues, PublicData } from "@shared/admin/types";
import { noticeKinds } from "@shared/notices/noticeKinds";
import { mockAiExamples } from "./aiExamples";
import type { PermissionNotice } from "@shared/notices/types";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import type { RoleChoice } from "@shared/roles/types";
import { initialShopHours, type ShopHours } from "@shared/shopHours/shopHours";
import type { ChangedDay } from "@shared/shopHours/types";
import type { UserAccess } from "@shared/userAccess/types";
import { auditKeepingNotices } from "./auditKeepingMocks";
import { authorizedUsers } from "@domain/mocks/authorizedUsers";

const expenseCategories = ["Alquiler", "Sueldos", "Servicios", "Impuestos", "Otros"];

// The values in use: the initial ones, and what was saved since the page opened.
let values = Object.fromEntries(
  Object.entries(paramCatalog).map(([id, { initial }]) => [id, initial]),
) as ParamValues;

// RF-CF-04: the shop's hours in use.
let shopHours = initialShopHours;

// ADR-0049 §4: invented «Datos públicos»; /admin?public=empty, none loaded.
let publicData: PublicData =
  new URLSearchParams(globalThis.location?.search).get("public") === "empty"
    ? { contactEmail: "" }
    : { contactEmail: "usuario1@ejemplo.com" };

// RF-US-38: the id each account is asked by.
const mockIdOf = (index: number): string => `mock-user-${index + 1}`;

// CU-19: each account with its roles, and the roles that can be given (the ones made in Roles too).
const withRoles = (user: AuthorizedUser, index: number): AuthorizedUser => ({
  ...user,
  ...(canDo("users.access") ? { id: mockIdOf(index) } : {}),
  roles: [...(mockUserRoles[user.email] ?? [])],
  ...guardedMark(user.email),
});

const roleChoices = (): RoleChoice[] =>
  [...mockRoles]
    .sort(
      (one, other) =>
        Number(Boolean(other.fixed)) - Number(Boolean(one.fixed)) ||
        (one.fixed ? 0 : one.name.localeCompare(other.name, "es")),
    )
    .map(({ id, name, description, permissions, fixed }) =>
      fixed ? { id, name, description, permissions, fixed } : { id, name, description, permissions },
    );

// ADR-0047 §3: each part only for whoever may see it, as the server sends them (backend/admin/adminParts.ts).
const exclusive = [...permissionCatalog.exclusive];

// ADR-0047 §9 RF-US-21: this morning's start gave the sample account SuperAdministrador back.
const ownerRoles = noticeKinds.ownerRoles;
const notices: PermissionNotice[] = [
  ...auditKeepingNotices(),
  {
    id: "notice-1",
    place: ownerRoles.place,
    text: ownerRoles.text({ roles: "SuperAdministrador", hasSignedIn: true }),
    when: "Hoy, 08:50",
  },
];

// RF-GE-10: the photos for the AI test go with the parameters, their notice with the others.
const examples = (): ReturnType<typeof mockAiExamples> => (canDo("params.edit") ? mockAiExamples() : null);

const noticesOf = (): PermissionNotice[] => [
  ...(canDo(ownerRoles.permission) ? notices : []),
  ...(examples()?.notices ?? []),
];

// The values this account may change (backend/admin/paramValues.ts).
const ownValues = (): Partial<ParamValues> =>
  Object.fromEntries(Object.entries(values).filter(([id]) => canDo(paramPermissionOf(id as ParamId))));

const systemPart = (): AdminParts => {
  const aiExamples = examples()?.aiExamples;
  return { publicData: { ...publicData }, ...(aiExamples ? { aiExamples } : {}) };
};

export const getAdminData = async (): Promise<AdminParts> => ({
  ...(canDo("params.business", "params.edit") ? { values: ownValues() } : {}),
  ...(canDo("params.business") ? { shopHours, categories: [...expenseCategories] } : {}),
  ...(canDo("params.edit") ? systemPart() : {}),
  ...(canDo("users.manage", "users.roles", "users.rolesSelf", ...exclusive)
    ? { users: authorizedUsers.map(withRoles) }
    : {}),
  ...(canDo("users.roles", "users.rolesSelf", "roles.manage", ...exclusive) ? { roles: roleChoices() } : {}),
  ...(noticesOf().length ? { notices: noticesOf() } : {}),
});

// CU-19 RF-US-38: from the roles as they are now, as the server answers.
export const getUserAccess = async (userId: string): Promise<UserAccess> => {
  const email = authorizedUsers.find((_, index) => mockIdOf(index) === userId)?.email ?? "";
  const held = roleChoices().filter(({ id }) => mockUserRoles[email]?.includes(id));
  return {
    name: email === "usuario2@ejemplo.com" ? "Usuario de prueba 2" : null,
    roles: held.map(({ id, name }) => ({ id, name })),
    can: permissionCatalog.permissions.flatMap(({ id }) => {
      const roleIds = held.filter(({ permissions }) => permissions.includes(id)).map((role) => role.id);
      return roleIds.length ? [{ id, roleIds }] : [];
    }),
  };
};

// Nobody else changes anything here.
export const listenUserAccessChanged: (listener: () => void) => () => void = () => () => undefined;

// RF-CF-02: applies the new values to every user (simulated: the server takes a moment).
export const saveParams = async (changed: Partial<ParamValues>): Promise<Partial<ParamValues>> => {
  values = { ...values, ...changed };
  return mockDelay(700, ownValues());
};

export const savePublicData = async (changed: Partial<PublicData>): Promise<PublicData> => {
  publicData = { ...publicData, ...changed };
  return mockDelay(700, { ...publicData });
};

export const saveShopHours = async (changed: ChangedDay[]): Promise<ShopHours> => {
  const openings = new Map(changed.map(({ day, opening }) => [day, opening]));
  shopHours = shopHours.map((opening, day) => openings.get(day) ?? (openings.has(day) ? null : opening));
  return mockDelay(700, shopHours);
};

// The screen already shows the change: the answer is not used.
export const addUser: (email: string, key: string) => Promise<AuthorizedUser[]> = async (email) => [
  ...authorizedUsers,
  { email, lastSeen: "Nunca entró" },
];

export const removeUser: (email: string, key: string) => Promise<AuthorizedUser[]> = async (email) =>
  authorizedUsers.filter((user) => user.email !== email);

export const addCategory: (name: string, position: number, key: string) => Promise<string[]> = async (
  name,
  position,
) => [...expenseCategories.slice(0, position), name, ...expenseCategories.slice(position)];

export const removeCategory: (name: string, key: string) => Promise<string[]> = async (name) =>
  expenseCategories.filter((category) => category !== name);

// CU-19: the roles of the person, kept for Roles to count them.
const rolesOf = (email: string): string[] => (mockUserRoles[email] ??= []);

const giveRole = (email: string, roleId: string): void => {
  const roles = rolesOf(email);
  if (!roles.includes(roleId)) roles.push(roleId);
};

const takeRole = (email: string, roleId: string): void => {
  mockUserRoles[email] = rolesOf(email).filter((id) => id !== roleId);
};

export const saveRoleSteps = async (
  email: string,
  steps: { roleId: string; isGiven: boolean }[],
  onSaved: (roleId: string) => void,
): Promise<void> => {
  // RF-US-29: what asks to confirm who acts, as the sheet says it.
  const asked = steps.flatMap(({ roleId, isGiven }) =>
    mockRoles.filter(({ id }) => id === roleId).map((role) => ({ role, isGiven })),
  );
  if (confirmNoteOf({ email, lastSeen: "" }, asked)) await mockConfirm();
  for (const { roleId, isGiven } of steps) {
    (isGiven ? giveRole : takeRole)(email, roleId);
    onSaved(roleId);
  }
};

export const deleteAiExamples: (key: string) => Promise<unknown> = async () => mockDelay(400, {});

export { getAuditKeeping, saveAuditKeeping } from "./auditKeepingMocks";
