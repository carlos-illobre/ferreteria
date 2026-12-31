// A role the application declares and the module never lets anyone delete or rename (ADR-0047 §2). What protects it is a
// permission, never who one is: givePermission, what giving or taking it asks for; editPermission, what changing its
// permissions asks for (null: nobody changes them). alwaysGrants: its permissions are fixed in code, without stored rows:
// the catalogue's exclusive ones and these (null: the stored ones). cannotRemoveFromSelf: nobody takes it from themselves.
import type { PermissionId } from "./types";

export interface FixedRole {
  id: string;
  name: string;
  givePermission: PermissionId;
  editPermission: PermissionId | null;
  alwaysGrants: readonly PermissionId[] | null;
  cannotRemoveFromSelf: boolean;
  initialPermissions: readonly PermissionId[];
}
