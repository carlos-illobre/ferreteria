// CU-19 RF-US-15 to RF-US-18, RF-US-28: the roles that Roles (P-20) and Administración (P-16) show, and who can give
// a missing permission. The permissions themselves come from the catalogue (permissionCatalog), not from the server.
import type { InferOutput } from "valibot";
import type { RoleDraft } from "@modules/access/shared/roleSchemas";
import type { AuthorizedUser } from "../admin/types";
import type { grantAskSchema, userRoleSchema } from "./schemas";

// The keys of the two roles the system brings (RF-US-17): never deleted nor renamed.
export type FixedRoleKey = "superAdmin" | "admin";

export interface Role {
  id: string;
  name: string;
  description: string;
  // With what they need, in the catalogue's order (ADR-0047 §2).
  permissions: string[];
  // How many people have it.
  people: number;
  // Someone with Administrador has it: it changes only with «Roles de un Administrador» (ADR-0047 §2).
  isHeldByAdmin?: true;
  // What the screen read: a save over a newer one is refused (RF-US-27).
  version: number;
  fixed?: FixedRoleKey;
}

// GET /api/roles/roles: every role, the fixed ones first, and the people who may sign in with their roles (RF-US-36),
// only for whoever sees them in Administración too (ADR-0047 §3).
export interface RolesData {
  roles: Role[];
  users?: AuthorizedUser[];
}

// A role as Administración offers it to give to a person (RF-US-18).
export interface RoleChoice {
  id: string;
  name: string;
  description: string;
  // What it grants, with what they need: it is given only by whoever holds them all (canDelegate).
  permissions: string[];
  fixed?: FixedRoleKey;
}

// What saving or deleting a role ends in: done, or someone changed it meanwhile, as it is now (RF-US-27); a
// deleted one comes back as null.
export type RoleSaved = { isChanged: false; role: Role } | { isChanged: true; role: Role | null };

// POST /api/roles/save: the role as it was edited, with the version it read; a new one has no id and version 0.
export type RoleEdit = RoleDraft;

// POST /api/admin/giveRole and /api/admin/takeRole: one role of one person (RF-US-27); they answer that person's
// roles as they are now.
export type UserRole = InferOutput<typeof userRoleSchema>;
export interface UserRoles {
  roles: string[];
}

// GET /api/roles/grant (RF-US-28): the roles that have the permission and the names of the people who can give
// them to the one asking, never their email. Without a permission, who can give them a role at all (RF-US-23).
export type GrantAsk = InferOutput<typeof grantAskSchema>;
export interface Granters {
  roles: string[];
  people: string[];
}
