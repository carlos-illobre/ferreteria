// The mock backend (ADR-0046): api.ts re-exports it until its slice connects it, with these same exports.
import { mockDelay } from "@lib/dev/mockDelay";
import type { AuthorizedUser, ParamGroup } from "@shared/admin/types";
import { authorizedUsers } from "./authorizedUsers";
import { expenseCategories, paramGroups } from "./params";

export interface AdminData {
  groups: ParamGroup[];
  // The values in use, by parameter id (today, the initial ones).
  values: Record<string, number>;
  categories: string[];
  users: AuthorizedUser[];
}

const initialValues = (): Record<string, number> =>
  Object.fromEntries(
    paramGroups
      .flatMap(({ blocks }) => blocks)
      .flatMap((block) => (block.type === "value" ? [block.cell] : block.type === "rows" ? block.cells : []))
      .map((cell) => [cell.id, cell.initial]),
  );

// Mock data until the backend exists.
export const getAdminData = async (): Promise<AdminData> => ({
  groups: paramGroups,
  values: initialValues(),
  categories: [...expenseCategories],
  users: [...authorizedUsers],
});

// RF-CF-02: applies the new values to every user (simulated: the server takes a moment).
export const saveParams = async (values: Record<string, number>): Promise<Record<string, number>> =>
  mockDelay(700, values);
