// CU-19 RF-US-18, RF-US-20, RF-US-24, RF-US-26, RF-US-27: gives or takes one role of one person with the access
// module's giveRole and takeRole, which ask for the permission of each case (a fixed role, one's own, an
// Administrador's, anyone else's), refuse giving a role with a permission one lacks and taking one's own
// SuperAdministrador. The person is looked up in the same transaction, so a role never lands on an account removed
// meanwhile (RF-US-25). The person is told once it changed, so their open screens redraw; it answers their roles as
// they are now. Its audit names the person and the role as they are called now (ADR-0050 §1.2), also when it is
// refused: the rows of user_role carry only ids.
import type { Context } from "hono";
import type { Transaction } from "kysely";
import { accessSetup } from "@backend/app/access";
import { auditSummary } from "@backend/app/audit";
import type { AppEnv } from "@backend/app/appEnv";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { Database } from "@backend/db/schema";
import { lostPermissions } from "@backend/app/lostPermissions";
import { tellPermissionsChanged } from "@backend/app/tellPermissionsChanged";
import { giveRole } from "@modules/access/server/giveRole";
import { rolePermissions } from "@modules/access/server/rolePermissions";
import { rolesOfUser } from "@modules/access/server/rolesOfUser";
import { takeRole } from "@modules/access/server/takeRole";
import type { UserRole, UserRoles } from "@shared/roles/types";

export type UserRoleChange = "give" | "take";

// The person the role is given to or taken from, named with its role for the audit.
const userIdOf = async (trx: Transaction<Database>, { email, roleId }: UserRole): Promise<string> => {
  const user = await trx
    .selectFrom("authorized_user")
    .select(["id", "name"])
    .where("email", "=", email)
    .where("removed_at", "is", null)
    .executeTakeFirst();
  if (!user) throw new ApiError(404, "user_not_found", "Nobody with that email may sign in.");
  const role = await trx.selectFrom("role").select("name").where("id", "=", roleId).executeTakeFirst();
  const roleTarget = role ? [{ kind: "role", id: roleId, name: role.name }] : [];
  auditSummary({ targets: [{ kind: "person", id: user.id, name: user.name ?? email }, ...roleTarget] });
  return user.id;
};

export const changeUserRole = async (
  c: Context<AppEnv>,
  { email, roleId }: UserRole,
  change: UserRoleChange,
): Promise<UserRoles> => {
  const { db, session, permissions } = c.var;
  const actor = { userId: session.userId, permissions };
  const operation = change === "give" ? giveRole : takeRole;
  const before = await rolePermissions(db, accessSetup, roleId);
  const { userId, isChanged } = await db.transaction().execute(async (trx) => {
    const userId = await userIdOf(trx, { email, roleId });
    const write = { db: trx, setup: accessSetup, actor };
    return { userId, isChanged: await operation(write, { userId, roleId }) };
  });
  if (isChanged) {
    await lostPermissions.note(db, { userIds: [userId], before, now: c.var.clock() });
    await tellPermissionsChanged([userId]);
  }
  return { roles: (await rolesOfUser(db, userId)).sort() };
};
