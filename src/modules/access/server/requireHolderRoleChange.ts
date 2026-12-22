// A common role someone with the rules' holder role holds (the Administrador) changes or goes only with that holder's
// permission (giveRolesOfHolder.permission, ADR-0047 §2): the same as changing that person's common roles, since
// changing the role changes what they can do. Taking permissions away counts. Read inside the write's transaction.
import type { Kysely } from "kysely";
import type { AccessSetup, Actor } from "./accessSetup";
import { requirePermission } from "./requirePermission";
import type { AccessTables } from "./tables";

export interface HolderRoleChange {
  actor: Actor;
  roleId: string;
}

// A fixed role has its own rules (authorizeRoleChange, deleteRole): this is for the common ones.
export const requireHolderRoleChange = async (
  db: Kysely<AccessTables>,
  setup: AccessSetup,
  { actor, roleId }: HolderRoleChange,
): Promise<void> => {
  const { rules, fixedRoles } = setup;
  if (fixedRoles.some(({ id }) => id === roleId)) return;
  const holder = await db
    .selectFrom("user_role as held")
    .innerJoin("user_role as holder", "holder.user_id", "held.user_id")
    .select("held.user_id")
    .where("held.role_id", "=", roleId)
    .where("holder.role_id", "=", rules.giveRolesOfHolder.roleId)
    .executeTakeFirst();
  if (holder !== undefined) requirePermission(setup, actor, rules.giveRolesOfHolder.permission);
};
