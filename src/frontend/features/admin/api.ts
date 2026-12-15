import { devCase } from "@lib/dev/devCase";
import { mockDelay } from "@lib/dev/mockDelay";
import type { AuthorizedUser, ParamGroup } from "@shared/admin/types";
import { authorizedUsers } from "./mocks/authorizedUsers";
import { expenseCategories, paramGroups } from "./mocks/params";

export interface AdminData {
  groups: ParamGroup[];
  // The values in use, by parameter id (today, the initial ones).
  values: Record<string, number>;
  categories: string[];
  users: AuthorizedUser[];
  // The group in sight and the values typed but not saved: the mockup's «Estados» (development only).
  group: string;
  draft: Record<string, string>;
}

const initialValues = (): Record<string, number> =>
  Object.fromEntries(
    paramGroups
      .flatMap(({ blocks }) => blocks)
      .flatMap((block) => (block.type === "value" ? [block.cell] : block.type === "rows" ? block.cells : []))
      .map((cell) => [cell.id, cell.initial]),
  );

// ?case=changed: the rounding typed at 500 and not saved; ?case=invalid: a negative number of days.
const drafts: Record<string, Record<string, string>> = {
  changed: { round: "500" },
  invalid: { paperDays: "-5" },
};

// Mock data until the backend exists.
export const getAdminData = async (): Promise<AdminData> => ({
  groups: paramGroups,
  values: initialValues(),
  categories: [...expenseCategories],
  users: [...authorizedUsers],
  group: devCase("mod") ?? (devCase() === "invalid" ? "sales" : "prices"),
  draft: drafts[devCase() ?? ""] ?? {},
});

// RF-CF-02: applies the new values to every user (simulated: the server takes a moment).
export const saveParams = async (values: Record<string, number>): Promise<Record<string, number>> =>
  mockDelay(700, values);
