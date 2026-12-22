// CU-19 RF-US-18, RF-US-20, RF-US-24, RF-US-26, RF-US-27: gives or takes one role of one person with the access
// module's giveRole and takeRole, which ask for the permission of each case (a fixed role, one's own, an
// Administrador's, anyone else's), refuse giving a role with a permission one lacks and taking one's own
// SuperAdministrador. The person is looked up in the same transaction, so a role never lands on an account removed
// meanwhile (RF-US-25). The person is told once it changed, so their open screens redraw; it answers their roles as
// they are now.
import type { Context } from "hono";
import type { Transaction } from "kysely";
import { accessSetup } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { Database } from "@backend/db/schema";
import { tellPermissionsChanged } from "@backend/app/tellPermissionsChanged";
import { giveRole } from "@modules/access/server/giveRole";
import { rolesOfUser } from "@modules/access/server/rolesOfUser";
import { takeRole } from "@modules/access/server/takeRole";
import type { UserRole, UserRoles } from "@shared/roles/types";

export type UserRoleChange = "give" | "take";

const userIdOf = async (trx: Transaction<Database>, email: string): Promise<string> => {
  const user = await trx
    .selectFrom("authorized_user")
    .select("id")
    .where("email", "=", email)
    .where("removed_at", "is", null)
    .executeTakeFirst();
  if (!user) throw new ApiError(404, "user_not_found", "Nobody with that email may sign in.");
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
  const { userId, isChanged } = await db.transaction().execute(async (trx) => {
    const userId = await userIdOf(trx, email);
    const write = { db: trx, setup: accessSetup, actor };
    return { userId, isChanged: await operation(write, { userId, roleId }) };
  });
  if (isChanged) await tellPermissionsChanged([userId]);
  return { roles: (await rolesOfUser(db, userId)).sort() };
};
