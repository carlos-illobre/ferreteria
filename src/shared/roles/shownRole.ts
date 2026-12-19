// RF-US-17: a role of the access module as Roles and Administración show it: a fixed one with its key and what the
// system says it is (the module keeps no description for it).
import type { Role as AccessRole } from "@modules/access/shared/types";
import { fixedRoleTexts } from "./fixedRoleTexts";
import type { FixedRoleKey, Role } from "./types";

export const shownRole = (role: AccessRole): Omit<Role, "people"> => {
  const { id, name, description, version, isFixed, permissions } = role;
  if (!isFixed) return { id, name, description, permissions, version };
  const fixed = id as FixedRoleKey;
  return { id, name, description: fixedRoleTexts[fixed], permissions, version, fixed };
};
