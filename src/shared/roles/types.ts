// CU-19 RF-US-15 to RF-US-18: the roles that Roles (P-20) and Administración (P-16) show, and the permissions they
// group (docs/requerimientos/permisos.md).

// The two roles the system brings (RF-US-17): never deleted nor renamed.
export type FixedRole = "superAdmin" | "admin";

// One permission as the screen Roles shows it: its name, its one line and what it needs (RF-US-15, RF-US-16).
export interface PermissionInfo {
  id: string;
  name: string;
  desc: string;
  // Marked by itself with this one, and kept marked while this one is (RF-US-16).
  needs: string[];
  // Only the SuperAdministrador has it; never offered for another role (RF-US-17).
  isExclusive?: boolean;
}

// The permissions of one screen, under its name.
export interface PermissionGroup {
  name: string;
  permissions: PermissionInfo[];
}

export interface Role {
  id: string;
  name: string;
  desc: string;
  permissions: string[];
  // How many people have it.
  people: number;
  // What the screen read: a save over a newer one is refused (RF-US-27).
  version: number;
  fixed?: FixedRole;
}

// What Roles shows: every role, the fixed ones first, and the permissions to choose from.
export interface RolesData {
  roles: Role[];
  groups: PermissionGroup[];
}

// A role as Administración offers it to give to a person (RF-US-18).
export interface RoleChoice {
  id: string;
  name: string;
  desc: string;
  fixed?: FixedRole;
}

// What saving or deleting a role answers: done, or someone changed it meanwhile, as it is now (RF-US-27); a
// deleted one comes back as null.
export type RoleSaved = { isChanged: false; role: Role } | { isChanged: true; role: Role | null };

// What Roles sends to save a role: as it was edited, with the version it read; a new one has no id.
export interface RoleEdit {
  id: string | null;
  name: string;
  desc: string;
  permissions: string[];
  version: number;
}
