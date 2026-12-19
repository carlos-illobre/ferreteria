// The mock backend (ADR-0046): what api.ts exports, answered in memory for pnpm dev, the previews, the visual
// tests and the stores' tests.
import { mockDelay } from "@lib/dev/mockDelay";
import { paramCatalog } from "@shared/admin/paramCatalog";
import { mockRoles, mockUserRoles } from "@domain/mocks/roles";
import type { AdminData, AuthorizedUser, ParamValues } from "@shared/admin/types";
import { adminMockParts } from "./adminMockParts";
import { authorizedUsers } from "./authorizedUsers";

const expenseCategories = ["Alquiler", "Sueldos", "Servicios", "Impuestos", "Otros"];

// The values in use: the initial ones, and what was saved since the page opened.
let values = Object.fromEntries(
  Object.entries(paramCatalog).map(([id, { initial }]) => [id, initial]),
) as ParamValues;

// CU-19: each account with its roles, and the roles that can be given (the ones made in Roles too).
const withRoles = (user: AuthorizedUser): AuthorizedUser => ({
  ...user,
  roles: [...(mockUserRoles[user.email] ?? [])],
});

const roleChoices = (): NonNullable<AdminData["roles"]> =>
  [...mockRoles]
    .sort(
      (one, other) =>
        Number(Boolean(other.fixed)) - Number(Boolean(one.fixed)) ||
        (one.fixed ? 0 : one.name.localeCompare(other.name, "es")),
    )
    .map(({ id, name, desc, fixed }) => (fixed ? { id, name, desc, fixed } : { id, name, desc }));

export const getAdminData = async (): Promise<AdminData> => ({
  ...(adminMockParts.hasParams ? { values: { ...values }, categories: [...expenseCategories] } : {}),
  users: authorizedUsers.map(withRoles),
  roles: roleChoices(),
});

// RF-CF-02: applies the new values to every user (simulated: the server takes a moment).
export const saveParams = async (changed: Partial<ParamValues>): Promise<ParamValues> => {
  values = { ...values, ...changed };
  return mockDelay(700, { ...values });
};

// The screen already shows the change: the answer is not used.
export const addUser = async (email: string): Promise<AuthorizedUser[]> => [
  ...authorizedUsers,
  { email, lastSeen: "Nunca entró" },
];

export const removeUser = async (email: string): Promise<AuthorizedUser[]> =>
  authorizedUsers.filter((user) => user.email !== email);

export const addCategory = async (name: string, position: number): Promise<string[]> => [
  ...expenseCategories.slice(0, position),
  name,
  ...expenseCategories.slice(position),
];

export const removeCategory = async (name: string): Promise<string[]> =>
  expenseCategories.filter((category) => category !== name);
