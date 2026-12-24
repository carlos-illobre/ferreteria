// Who may do what in the database in use, to restore a copy made before (ADR-0048 §12, ADR-0057 §5; S7 SRV-2 and
// SRV-4): the accounts removed (keepRemoved) and every role and permission given (accessChanges). An installation
// that restores its own copies reads it from its database. Preproduction restores production's, whose access its own
// database does not know: `bajar` leaves production's in the copy's .json (withAccessNow), and accessNowOf reads it
// there. People by their profile name, never their email.
import type { Kysely } from "kysely";
import * as v from "valibot";
import { personName } from "@backend/app/personName";
import type { Database } from "@backend/db/schema";

const text = v.pipe(v.string(), v.maxLength(200));
const listOf = <Item extends v.GenericSchema>(item: Item) => v.pipe(v.array(item), v.maxLength(20_000));
const namedSchema = listOf(v.object({ id: text, name: text }));
const pairsSchema = listOf(v.object({ owner: text, item: text }));

const accessNowSchema = v.object({
  // When it was read.
  at: v.pipe(v.string(), v.isoTimestamp()),
  removed: listOf(v.object({ id: text, removedAt: v.pipe(v.string(), v.isoTimestamp()) })),
  // user and role; role and permission.
  userRoles: pairsSchema,
  rolePermissions: pairsSchema,
  roles: namedSchema,
  // Who holds a role or was removed.
  people: namedSchema,
});

export type AccessNow = v.InferOutput<typeof accessNowSchema>;
export type AccessPair = AccessNow["userRoles"][number];

const removedOf = async (db: Kysely<Database>): Promise<AccessNow["removed"]> =>
  (
    await db
      .selectFrom("authorized_user")
      .select(["id", "removed_at"])
      .where("removed_at", "is not", null)
      .orderBy("removed_at")
      .execute()
  ).map(({ id, removed_at }) => ({ id, removedAt: String(removed_at) }));

const peopleOf = async (db: Kysely<Database>, ids: Iterable<string>): Promise<AccessNow["people"]> => {
  const people: AccessNow["people"] = [];
  for (const id of new Set(ids)) people.push({ id, name: (await personName(db, id)).slice(0, 200) });
  return people;
};

export const readAccessNow = async (db: Kysely<Database>, now: Date): Promise<AccessNow> => {
  const removed = await removedOf(db);
  const userRoles = await db
    .selectFrom("user_role")
    .select(["user_id as owner", "role_id as item"])
    .orderBy("user_id")
    .orderBy("role_id")
    .execute();
  const rolePermissions = await db
    .selectFrom("role_permission")
    .select(["role_id as owner", "permission as item"])
    .orderBy("role_id")
    .orderBy("permission")
    .execute();
  const roles = await db.selectFrom("role").select(["id", "name"]).execute();
  const people = await peopleOf(db, [...removed.map(({ id }) => id), ...userRoles.map(({ owner }) => owner)]);
  return { at: now.toISOString(), removed, userRoles, rolePermissions, roles, people };
};

// The copy's .json with it; the .json was already checked (checkDownload).
export const withAccessNow = (manifest: Buffer, accessNow: AccessNow): string =>
  JSON.stringify({ ...(JSON.parse(String(manifest)) as object), accessNow });

// null: the .json does not say it.
export const accessNowOf = (manifest: Buffer): AccessNow | null => {
  try {
    const parsed = v.safeParse(v.object({ accessNow: accessNowSchema }), JSON.parse(String(manifest)));
    return parsed.success ? parsed.output.accessNow : null;
  } catch {
    return null;
  }
};
