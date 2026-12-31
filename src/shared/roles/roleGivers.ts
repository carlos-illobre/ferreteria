// RF-US-18 RF-US-32 (ADR-0064): what giving any other role asks for, to somebody else and to oneself; with both, a role may
// be given permissions one does not have. For the server (app/access.ts) and the screens alike.
import type { PermissionId } from "@modules/access/shared/types";

export const roleGivers = { others: "users.roles", oneself: "users.rolesSelf" } as const satisfies Record<
  string,
  PermissionId
>;
