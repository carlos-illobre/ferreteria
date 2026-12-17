// The mock backend (ADR-0046): what api.ts exports, answered in memory for pnpm dev, the previews, the visual
// tests and the stores' tests.
import { mockDelay } from "@lib/dev/mockDelay";
import { paramCatalog } from "@shared/admin/paramCatalog";
import type { AdminData, AuthorizedUser, ParamValues } from "@shared/admin/types";
import { authorizedUsers } from "./authorizedUsers";

const expenseCategories = ["Alquiler", "Sueldos", "Servicios", "Impuestos", "Otros"];

// The values in use: the initial ones, and what was saved since the page opened.
let values = Object.fromEntries(
  Object.entries(paramCatalog).map(([id, { initial }]) => [id, initial]),
) as ParamValues;

export const getAdminData = async (): Promise<AdminData> => ({
  values: { ...values },
  categories: [...expenseCategories],
  users: [...authorizedUsers],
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
