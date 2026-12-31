// CU-19 RF-US-24, RF-US-25, RF-US-27: deletes a role that is not fixed with the access module's deleteRole, at the
// version the screen saw; whoever held it loses it and is told, so their open screens redraw.
import type { Context } from "hono";
import type { Transaction } from "kysely";
import { accessSetup } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { lostPermissions } from "@backend/app/lostPermissions";
import { tellPermissionsChanged } from "@backend/app/tellPermissionsChanged";
import type { Database } from "@backend/db/schema";
import { deleteRole } from "@modules/access/server/deleteRole";
import { rolePermissions } from "@modules/access/server/rolePermissions";
import type { RoleDeletion } from "@modules/access/shared/roleSchemas";

// The screen names them by their email. One that is nobody's any more stays as it came: it is not among the role's.
const idsOf = async (
  trx: Transaction<Database>,
  emails: RoleDeletion["holders"],
): Promise<RoleDeletion["holders"]> => {
  if (!emails?.length) return emails;
  const found = await trx
    .selectFrom("authorized_user")
    .select(["id", "email"])
    .where("email", "in", emails)
    .where("removed_at", "is", null)
    .execute();
  const ids = new Map(found.map(({ id, email }) => [email, id]));
  return emails.map((email) => ids.get(email) ?? email);
};

export const removeRole = async (c: Context<AppEnv>, deletion: RoleDeletion): Promise<{ id: string }> => {
  const { db, session, permissions } = c.var;
  const actor = { userId: session.userId, permissions, isConfirmed: session.isConfirmed };
  const before = await rolePermissions(db, accessSetup, deletion.id);
  const { userIds } = await db.transaction().execute(async (trx) => {
    const holders = await idsOf(trx, deletion.holders);
    return deleteRole({ db: trx, setup: accessSetup, actor }, { ...deletion, holders });
  });
  await lostPermissions.note(db, { userIds, before, now: c.var.clock() });
  await tellPermissionsChanged(userIds);
  return { id: deletion.id };
};
