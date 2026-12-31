// CU-02, RF-CF-04: the value in use of the parameters the person may change, in their own unit, as Administración shows
// them; the others are not sent (ADR-0047 §3).
import type { Kysely } from "kysely";
import { readParams } from "@backend/app/readParams";
import type { Database } from "@backend/db/schema";
import type { PermissionId } from "@modules/access/shared/types";
import { paramPermissionOf } from "@shared/admin/paramPermissions";
import type { ParamId, ParamValues } from "@shared/admin/types";

export const paramValues = async (
  db: Kysely<Database>,
  permissions: ReadonlySet<PermissionId>,
): Promise<Partial<ParamValues>> =>
  Object.fromEntries(
    Object.entries(await readParams(db))
      .filter(([id]) => permissions.has(paramPermissionOf(id as ParamId)))
      .map(([id, valueE4]) => [id, valueE4 / 10_000]),
  );
