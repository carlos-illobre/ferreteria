// RF-US-28, RF-US-23, ADR-0047 §3: who can give the one asking a missing permission: the roles that have it and the
// names of the people who may give those roles (the access module's whoCanGrant); without a permission, the people
// who may give them a role at all. Only by the name of their Google account, never by email: someone who never
// signed in with Google has none yet and is not named.
import type { Context } from "hono";
import type { Kysely } from "kysely";
import { accessSetup } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import type { Database } from "@backend/db/schema";
import { grantedPermissions } from "@modules/access/server/grantedPermissions";
import { readGrants } from "@modules/access/server/readGrants";
import { whoCanGrant } from "@modules/access/server/whoCanGrant";
import type { GrantAsk, Granters } from "@shared/roles/types";

// RF-US-23: an account without roles gets a common role from whoever may give one to someone else.
const giversOfRoles = async (db: Kysely<Database>, askerId: string): Promise<string[]> => {
  const grants = await readGrants(db, null);
  const userIds = [...new Set(grants.map(({ user_id }) => user_id))];
  return userIds.filter((userId) => {
    const held = grants.filter(({ user_id }) => user_id === userId);
    return userId !== askerId && grantedPermissions(accessSetup, held).has(accessSetup.rules.giveRoles);
  });
};

const namesOf = async (db: Kysely<Database>, userIds: string[]): Promise<string[]> => {
  if (userIds.length === 0) return [];
  const rows = await db
    .selectFrom("authorized_user")
    .select("name")
    .where("id", "in", userIds)
    .where("removed_at", "is", null)
    .where("name", "is not", null)
    .orderBy("name")
    .execute();
  return rows.map(({ name }) => name as string);
};

export const grantersOf = async (c: Context<AppEnv>, { permission }: GrantAsk): Promise<Granters> => {
  const { db, session } = c.var;
  if (permission === undefined)
    return { roles: [], people: await namesOf(db, await giversOfRoles(db, session.userId)) };
  const { roles, userIds } = await whoCanGrant(db, accessSetup, { permission, askerId: session.userId });
  return { roles: roles.map(({ name }) => name), people: await namesOf(db, userIds) };
};
