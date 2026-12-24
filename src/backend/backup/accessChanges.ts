// The changes of roles and permissions made after the copy (ADR-0048 §12; S2 report 1 SRV-2; S7 SRV-4): a restore
// leaves them as the copy has them, and the terminal lists each, for the owner to look over in Administración. One
// line per role a person has now and not in the restored database, or the other way, and the same per permission of a
// role; a person by their profile name, never their email.
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import type { AccessNow, AccessPair } from "./accessNow";

const keyOf = ({ owner, item }: AccessPair): string => JSON.stringify([owner, item]);

// What `one` has and `other` does not.
const onlyIn = (one: AccessPair[], other: AccessPair[]): AccessPair[] => {
  const keys = new Set(other.map(keyOf));
  return one.filter((pair) => !keys.has(keyOf(pair)));
};

const permissionName = (id: string): string =>
  permissionCatalog.permissions.find((permission) => permission.id === id)?.name ?? id;

const has = (isBack: boolean): string => (isBack ? "vuelve a tener" : "deja de tener");

// The last one with the id wins. Everyone and every role of a pair is in its own access.
export const nameIn = (named: AccessNow["people"], id: string): string =>
  named.findLast((one) => one.id === id)?.name as string;

export const accessChanges = (now: AccessNow, restored: AccessNow): string[] => {
  // The name in use for a person, the copy's for a role: the one it has after the restore.
  const personOf = (id: string): string => nameIn([...restored.people, ...now.people], id);
  const roleOf = (id: string): string => nameIn([...now.roles, ...restored.roles], id);
  return [true, false].flatMap((isBack) => {
    const [from, to] = isBack ? [restored, now] : [now, restored];
    return [
      ...onlyIn(from.userRoles, to.userRoles).map(
        ({ owner, item }) => `${personOf(owner)} ${has(isBack)} el rol «${roleOf(item)}».`,
      ),
      ...onlyIn(from.rolePermissions, to.rolePermissions).map(
        ({ owner, item }) => `El rol «${roleOf(owner)}» ${has(isBack)} el permiso «${permissionName(item)}».`,
      ),
    ];
  });
};
