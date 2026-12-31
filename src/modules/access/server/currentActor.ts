// Who acts, as the write's own transaction reads them (ADR-0047 §2, §3): the permissions the request was allowed with,
// less any taken away since, so two people taking each other's power at once cannot both succeed (RF-US-20) and an
// action already in flight cannot use a role just lost. held: everything their roles grant now, also what still
// waits for a confirmation (confirmGate.ts).
import type { Kysely } from "kysely";
import type { PermissionId } from "../shared/types";
import type { AccessSetup, Actor } from "./accessSetup";
import { permissionsOf } from "./permissionsOf";
import type { AccessTables } from "./tables";

export interface CurrentActor extends Actor {
  held: ReadonlySet<PermissionId>;
}

export const currentActor = async (
  db: Kysely<AccessTables>,
  setup: AccessSetup,
  { userId, permissions, isConfirmed = false }: Actor,
): Promise<CurrentActor> => {
  const held = await permissionsOf(db, userId, setup);
  return { userId, held, isConfirmed, permissions: new Set([...permissions].filter((id) => held.has(id))) };
};
