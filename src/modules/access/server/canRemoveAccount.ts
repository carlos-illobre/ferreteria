// Whether the actor may remove a user's account (RF-US-20, ADR-0047 §2): one holding a fixed role, or a guarded permission, asks for the
// rules' removeFixedAccount; any other, removeAccount. The host keeps its own rules (never one's own account) and
// passes its open transaction: who acts is read there (currentActor), so two people removing each other at once
// cannot both succeed.
import type { Kysely } from "kysely";
import type { AccessSetup, Actor } from "./accessSetup";
import { currentActor } from "./currentActor";
import { isGuardedAccount } from "./isGuardedAccount";
import { readGrants } from "./readGrants";
import type { AccessTables } from "./tables";

export interface AccountRemoval {
  actor: Actor;
  userId: string;
}

export const canRemoveAccount = async (
  db: Kysely<AccessTables>,
  setup: AccessSetup,
  { actor, userId }: AccountRemoval,
): Promise<boolean> => {
  const isGuarded = isGuardedAccount(setup, await readGrants(db, userId));
  const { permissions } = await currentActor(db, setup, actor);
  const permission = isGuarded ? setup.rules.removeFixedAccount : setup.rules.removeAccount;
  if (!permissions.has(permission)) return false;
  setup.onPermissionUsed?.(permission);
  return true;
};
