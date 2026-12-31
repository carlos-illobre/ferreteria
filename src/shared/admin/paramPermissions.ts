// What changes each parameter (permisos.md): its group's permission, the business's or the system's.
import type { PermissionId } from "@modules/access/shared/types";
import { cellsOf } from "./cellsOf";
import { paramGroups } from "./paramGroups";
import type { ParamId } from "./types";

const permissions: ReadonlyMap<ParamId, PermissionId> = new Map(
  paramGroups.flatMap(({ blocks, permission }) =>
    blocks.flatMap((block) => cellsOf(block).map(({ id }) => [id, permission] as const)),
  ),
);

// Every parameter is in a group (paramGroups.test.ts).
export const paramPermissionOf = (id: ParamId): PermissionId => permissions.get(id) as PermissionId;
