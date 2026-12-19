// A role the application declares and the module never lets anyone delete or rename (ADR-0047 §2).
// givePermission: what giving or taking it asks for; editPermission: what changing its permissions asks for (null:
// nobody changes them); isExclusiveOnly: its permissions are the catalogue's exclusive ones, without stored rows;
// cannotRemoveFromSelf: nobody takes it away from themselves.
import type { PermissionId } from "./types";

export interface FixedRole {
  id: string;
  name: string;
  givePermission: PermissionId;
  editPermission: PermissionId | null;
  isExclusiveOnly: boolean;
  cannotRemoveFromSelf: boolean;
  initialPermissions: readonly PermissionId[];
}
