// What the host gives the module once, when it plugs it in (ADR-0047 §2): its catalogue, its fixed roles, which
// of its permissions the rules about roles ask for, and the limits (RF-US-26, defaultAccessLimits).
import type { FixedRole } from "../shared/fixedRoles";
import type { PermissionCatalog, PermissionId } from "../shared/types";

export interface AccessRules {
  // Create, change and delete the common (not fixed) roles.
  manageRoles: PermissionId;
  // Give and take common roles: to oneself; to anyone else.
  giveOwnRoles: PermissionId;
  giveRoles: PermissionId;
  // The roles with a guarded permission: make, change and delete them (with manageRoles); give and take them.
  manageGuarded: PermissionId;
  giveGuarded: PermissionId;
  // Remove an account without a fixed role nor a guarded permission; with one.
  removeAccount: PermissionId;
  removeFixedAccount: PermissionId;
}

export interface AccessLimits {
  roles: number;
  rolesPerUser: number;
}

export interface AccessSetup {
  catalog: PermissionCatalog;
  fixedRoles: readonly FixedRole[];
  rules: AccessRules;
  limits: AccessLimits;
  // Optional: told the permission that let an action through, by allow and by each operation's check (ADR-0047 §1),
  // so the host can say why it was let through (an audit); allow.signedIn tells anyoneSignedIn.
  onPermissionUsed?: (id: PermissionId) => void;
}

// Who is acting: their user id and the permissions read for this request.
export interface Actor {
  userId: string;
  permissions: ReadonlySet<PermissionId>;
  // Whether the session proved who acts a moment ago, for what is provenGiving; not said, it did not.
  isConfirmed?: boolean;
}
