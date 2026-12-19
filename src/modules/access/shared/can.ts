// Whether a set of permissions lets someone do one thing, or any of several (ADR-0047 §1, §5).
import type { PermissionId } from "./types";

export const can = (permissions: ReadonlySet<PermissionId>, id: PermissionId): boolean => permissions.has(id);

export const canAny = (permissions: ReadonlySet<PermissionId>, ids: readonly PermissionId[]): boolean =>
  ids.some((id) => permissions.has(id));
