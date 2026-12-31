// CU-19 RF-US-38: what one person can do, for whoever may look at it. The names of the permissions come from the catalogue, not
// from the server; what the person cannot do is the rest of it.
import type { PermissionId } from "@modules/access/shared/types";

export interface HeldRole {
  id: string;
  name: string;
}

export interface HeldPermission {
  id: PermissionId;
  // The ids of the person's roles that give it.
  roleIds: string[];
}

// GET /api/admin/userAccess?email=…
export interface UserAccess {
  // Their Google name, once they came in.
  name: string | null;
  // The fixed ones first, then by name, as Roles lists them.
  roles: HeldRole[];
  // In the catalogue's order.
  can: HeldPermission[];
}
