// Whether any of these permissions, a role's, is one of a marked set of the catalogue (guarded, provenGiving): what a role asks
// for comes from what it grants, never from which role it is (ADR-0064).
import type { PermissionId } from "./types";

export const hasAny = (marked: ReadonlySet<PermissionId>, ids: Iterable<PermissionId>): boolean =>
  [...ids].some((id) => marked.has(id));
