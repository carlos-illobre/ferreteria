// What a role may be given (ADR-0064): what is put in a role reaches whoever has it, also oneself. So a permission one does
// not hold goes into a role only by whoever may give roles to others and to themselves; anyone else puts only what they
// hold. An exclusive permission goes into none (checkRolePermissions).
import type { PermissionId } from "./types";

export interface Delegation {
  held: ReadonlySet<PermissionId>;
  // The rules' giveRoles and giveOwnRoles.
  givers: readonly PermissionId[];
}

export const canDelegate = ({ held, givers }: Delegation, ids: readonly PermissionId[]): boolean =>
  givers.every((id) => held.has(id)) || ids.every((id) => held.has(id));
