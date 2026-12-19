// Whether the actor may remove a user's account (RF-US-20, ADR-0047 §2): one holding a fixed role asks for the
// rules' removeFixedAccount; any other, removeAccount. The host keeps its own rules (never one's own account).
import type { Kysely } from "kysely";
import type { AccessSetup, Actor } from "./accessSetup";
import { rolesOfUser } from "./rolesOfUser";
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
  const held = await rolesOfUser(db, userId);
  const holdsFixed = setup.fixedRoles.some(({ id }) => held.includes(id));
  return actor.permissions.has(holdsFixed ? setup.rules.removeFixedAccount : setup.rules.removeAccount);
};
