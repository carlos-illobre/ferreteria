// The access module's data, for the server and the screens alike (ADR-0047 §1): permissions are fixed in code,
// roles are made in the app and a person may hold several.
export type PermissionId = string;

// One permission as its feature declares it. needs: the permissions it cannot work without (marked with it);
// exclusive: only a fixed role with alwaysGrants has it, and no role may store it; confirm: an action uses it only
// right after the session proved who acts (createAllow's isConfirmedOf); guarded: a role with it is managed (made, changed,
// deleted, given and taken) only with the rules' own permissions for those; provenGiving: giving somebody a role with it, or
// adding it to a role somebody has, asks for the same proof, taking it away does not.
export interface PermissionDeclaration {
  id: PermissionId;
  group: string;
  name: string;
  explanation: string;
  needs: readonly PermissionId[];
  exclusive?: true;
  confirm?: true;
  guarded?: true;
  provenGiving?: true;
}

export interface PermissionGroup {
  name: string;
  ids: readonly PermissionId[];
}

// Built once by buildCatalog: closure holds, for each id, everything it needs directly or through another.
export interface PermissionCatalog {
  permissions: readonly PermissionDeclaration[];
  groups: readonly PermissionGroup[];
  closure: ReadonlyMap<PermissionId, readonly PermissionId[]>;
  exclusive: ReadonlySet<PermissionId>;
  confirm: ReadonlySet<PermissionId>;
  guarded: ReadonlySet<PermissionId>;
  provenGiving: ReadonlySet<PermissionId>;
}

// A role as the screens show it: its permissions with what they need, in the catalogue's order. version goes up
// on every change, so a save made over an old copy is refused (role_changed).
export interface Role {
  id: string;
  name: string;
  description: string;
  version: number;
  isFixed: boolean;
  permissions: PermissionId[];
}
