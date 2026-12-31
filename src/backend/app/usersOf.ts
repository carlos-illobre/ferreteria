// RF-US-01, RF-US-18: the accounts that may sign in, oldest first, with when each was last seen and the ids of its
// roles; a removed one is not listed. The one asking is marked: nobody takes their own access away (RF-US-11).
// One whose removal asks for more (isGuardedAccount, RF-US-20) says so, also to whoever does not get the roles.
import type { Context } from "hono";
import type { Kysely } from "kysely";
import type { AppEnv } from "@backend/app/appEnv";
import { whenText } from "@backend/app/whenText";
import type { Database } from "@backend/db/schema";
import { isGuardedAccount } from "@modules/access/server/isGuardedAccount";
import { readGrants, type UserGrant } from "@modules/access/server/readGrants";
import { can } from "@modules/access/shared/can";
import type { AuthorizedUser } from "@shared/admin/types";
import { accessSetup } from "./access";

export const usersOf = async (c: Context<AppEnv>): Promise<AuthorizedUser[]> => {
  const { db } = c.var;
  const rows = await db
    .selectFrom("authorized_user")
    .select(["id", "email", "last_seen_at"])
    .where("removed_at", "is", null)
    .orderBy("created_at")
    .orderBy("id")
    .execute();
  const reader: Kysely<Database> = db;
  const held = await readGrants(reader, null);
  const grantsOf = (id: string): UserGrant[] => held.filter(({ user_id }) => user_id === id);
  // Held is enough, also while it waits for a confirmation: it only tells which account each one is (RF-US-38).
  const canLook = can(c.var.heldPermissions, "users.access");
  const now = c.var.clock();
  return rows.map(({ id, email, last_seen_at }) => ({
    ...(canLook ? { id } : {}),
    email,
    lastSeen: last_seen_at === null ? "Nunca entró" : whenText(new Date(last_seen_at), now),
    roles: [...new Set(grantsOf(id).map(({ role_id }) => role_id))].sort(),
    ...(isGuardedAccount(accessSetup, grantsOf(id)) ? { isGuarded: true } : {}),
    ...(id === c.var.session.userId ? { isYou: true } : {}),
  }));
};
