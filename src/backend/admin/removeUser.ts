// RF-US-01, RF-US-11, RF-US-20, RF-US-25: an account's access is taken away with users.manage, or with
// fixed.removeAccount when it holds a fixed role (ADR-0047 §2), but never one's own, so someone can always sign in.
// The user is kept (what it did still says who, ADR-0023 §6) without its roles: authorized again, it enters without
// any. Its sessions end, but stay so that its devices learn the account was taken away and forget what they kept
// (RF-US-31); its passkeys go (ADR-0031 §5), its shortcuts too (ADR-0058 §5), and its open screens stop getting events (ADR-0030).
import type { Context } from "hono";
import type { Kysely, Transaction } from "kysely";
import { accessSetup } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { ApiError } from "@modules/request-guard/server/apiError";
import { events } from "@backend/app/events";
import { forgetSettings } from "@backend/app/forgetSettings";
import { signin } from "@backend/app/signin";
import { tellUserAccessChanged } from "@backend/app/tellUserAccessChanged";
import type { Database } from "@backend/db/schema";
import { AccessError } from "@modules/access/server/accessError";
import { canRemoveAccount } from "@modules/access/server/canRemoveAccount";
import { closeAccountKeys } from "@modules/offline-queue/server/closeAccountKeys";
import { ownTables } from "@modules/offline-queue/server/ownTables";
import { removeUserRoles } from "@modules/access/server/removeUserRoles";
import type { AuthorizedUser, UserEmail } from "@shared/admin/types";
import { usersOf } from "@backend/app/usersOf";

const endAccess = async (trx: Transaction<Database>, userId: string, now: Date): Promise<void> => {
  const removedAt = now.toISOString();
  await trx.updateTable("authorized_user").set({ removed_at: removedAt }).where("id", "=", userId).execute();
  // The colours, the motion and the shortcuts they chose (ADR-0058 §5).
  await forgetSettings(trx, userId);
  await signin.endUserSessions(trx, userId);
  await removeUserRoles(trx, userId);
  // What its devices still keep does not go in by itself (ADR-0060 §3).
  const all: Kysely<Database> = trx;
  await closeAccountKeys(ownTables(all), { userId, now });
};

export const removeUser = async (c: Context<AppEnv>, { email }: UserEmail): Promise<AuthorizedUser[]> => {
  const { db, clock, session, permissions } = c.var;
  if (email === session.email.toLowerCase())
    throw new ApiError(409, "own_email", "Nobody can take their own access away.");
  const removedId = await db.transaction().execute(async (trx) => {
    const removed = await trx
      .selectFrom("authorized_user")
      .select("id")
      .where("email", "=", email)
      .where("id", "!=", session.userId)
      .executeTakeFirst();
    if (!removed) return undefined;
    const actor = { userId: session.userId, permissions };
    const reader: Kysely<Database> = trx;
    if (!(await canRemoveAccount(reader, accessSetup, { actor, userId: removed.id })))
      throw new AccessError(403, {
        code: "no_permission",
        message: "This needs a permission you do not have.",
        // Whoever got here has users.manage: what is lacking is the one for a guarded account.
        permission: "fixed.removeAccount",
      });
    await endAccess(trx, removed.id, clock());
    return removed.id;
  });
  if (removedId) {
    events.close(removedId);
    await tellUserAccessChanged();
  }
  return usersOf(c);
};
