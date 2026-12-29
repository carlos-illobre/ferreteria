// RF-US-17 (ADR-0047 §2): a fixed role's id is its key, superAdmin or admin.
import type { FixedRoleKey } from "@shared/roles/types";

const fixedKeys: readonly string[] = ["superAdmin", "admin"] satisfies FixedRoleKey[];

export const isFixedRole = (roleId: string): roleId is FixedRoleKey => fixedKeys.includes(roleId);
