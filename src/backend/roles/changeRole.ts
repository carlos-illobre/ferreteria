// CU-19 RF-US-16, RF-US-17, RF-US-24, RF-US-26, RF-US-27: creates or changes a role with the access module's
// saveRole, which asks for the permission of each case and refuses a version someone else changed. Whoever holds
// it is told once it is saved, so their open screens redraw.
import type { Context } from "hono";
import { accessSetup } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { lostPermissions } from "@backend/app/lostPermissions";
import { newId } from "@backend/app/newId";
import { tellPermissionsChanged } from "@backend/app/tellPermissionsChanged";
import { rolePermissions } from "@modules/access/server/rolePermissions";
import { saveRole } from "@modules/access/server/saveRole";
import type { Role, RoleEdit } from "@shared/roles/types";
import { rolesOf } from "./rolesOf";

export const changeRole = async (c: Context<AppEnv>, draft: RoleEdit): Promise<{ role: Role }> => {
  const { db, clock, session, permissions } = c.var;
  const now = clock();
  const actor = { userId: session.userId, permissions, isConfirmed: session.isConfirmed };
  const before = await rolePermissions(db, accessSetup, draft.id ?? "");
  const saved = await db.transaction().execute((trx) =>
    saveRole({ db: trx, setup: accessSetup, actor }, draft, {
      id: newId(now),
      createdAt: now.toISOString(),
    }),
  );
  await lostPermissions.note(db, { userIds: saved.userIds, before, now });
  await tellPermissionsChanged(saved.userIds);
  const role = (await rolesOf(db)).find(({ id }) => id === saved.id) as Role;
  return { role };
};
