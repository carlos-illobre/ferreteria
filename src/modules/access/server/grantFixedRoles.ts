// Gives a user every fixed role (RF-US-21, ADR-0047 §6): the account of the install and the anchor. Leaves the
// roles they already hold as they are.
import type { Kysely } from "kysely";
import type { FixedRole } from "../shared/fixedRoles";
import type { AccessTables } from "./tables";

export const grantFixedRoles = async (
  db: Kysely<AccessTables>,
  fixedRoles: readonly FixedRole[],
  userId: string,
): Promise<void> => {
  await db
    .insertInto("user_role")
    .values(fixedRoles.map(({ id }) => ({ user_id: userId, role_id: id })))
    .onConflict((conflict) => conflict.doNothing())
    .execute();
};
