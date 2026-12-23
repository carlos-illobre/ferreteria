// The changes of roles and permissions made after the copy (ADR-0048 §12; S2 report 1 SRV-2): a restore leaves them
// as the copy has them, and the terminal lists each, for the owner to look over in Administración. One line per role
// a person has in one database and not in the other, and per permission a role has in one and not in the other; a
// person by their profile name, never their email.
import type { Kysely } from "kysely";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { personName } from "@backend/app/personName";
import type { Database } from "@backend/db/schema";

interface Pair {
  owner: string;
  item: string;
}

interface Pairs {
  userRoles: Pair[];
  rolePermissions: Pair[];
  roleNames: Map<string, string>;
}

const pairsOf = async (db: Kysely<Database>): Promise<Pairs> => ({
  userRoles: await db
    .selectFrom("user_role")
    .select(["user_id as owner", "role_id as item"])
    .orderBy("user_id")
    .orderBy("role_id")
    .execute(),
  rolePermissions: await db
    .selectFrom("role_permission")
    .select(["role_id as owner", "permission as item"])
    .orderBy("role_id")
    .orderBy("permission")
    .execute(),
  roleNames: new Map(
    (await db.selectFrom("role").select(["id", "name"]).execute()).map(({ id, name }) => [id, name]),
  ),
});

const keyOf = ({ owner, item }: Pair): string => JSON.stringify([owner, item]);

// What `one` has and `other` does not.
const onlyIn = (one: Pair[], other: Pair[]): Pair[] => {
  const keys = new Set(other.map(keyOf));
  return one.filter((pair) => !keys.has(keyOf(pair)));
};

const permissionName = (id: string): string =>
  permissionCatalog.permissions.find((permission) => permission.id === id)?.name ?? id;

const has = (isBack: boolean): string => (isBack ? "vuelve a tener" : "deja de tener");

export const accessChanges = async (
  live: Kysely<Database>,
  restored: Kysely<Database>,
): Promise<string[]> => {
  const [now, copy] = [await pairsOf(live), await pairsOf(restored)];
  // The copy's name wins: it is the one the role has after the restore. Every pair's role is in its database.
  const names = new Map([...now.roleNames, ...copy.roleNames]);
  const roleName = (id: string): string => names.get(id) as string;
  const lines: string[] = [];
  for (const isBack of [true, false]) {
    const [from, to] = isBack ? [copy, now] : [now, copy];
    for (const { owner, item } of onlyIn(from.userRoles, to.userRoles))
      lines.push(`${await personName(live, owner)} ${has(isBack)} el rol «${roleName(item)}».`);
    for (const { owner, item } of onlyIn(from.rolePermissions, to.rolePermissions))
      lines.push(`El rol «${roleName(owner)}» ${has(isBack)} el permiso «${permissionName(item)}».`);
  }
  return lines;
};
