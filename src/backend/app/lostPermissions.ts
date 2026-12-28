// The permissions somebody just lost (S5 UI-1, RF-AU-11, ADR-0052 §6): what a person did while they held one may arrive
// a moment after a role was taken from them or changed (a save that waited for «Deshacer»). It is refused as any other,
// but it is no suspicious request. Noted once the change commits, only what that account no longer holds by any other
// role, never an exclusive one, for the seconds of securityLimits, in the process's memory and without timers.
import type { Kysely } from "kysely";
import { permissionsOf } from "@modules/access/server/permissionsOf";
import type { PermissionId } from "@modules/access/shared/types";
import { securityLimits } from "@shared/security/securityLimits";
import type { Database } from "@backend/db/schema";
import { accessSetup } from "./access";

interface Change {
  userIds: readonly string[];
  // What the role taken or changed gave before.
  before: ReadonlySet<PermissionId>;
  now: Date;
}

const windowMs = securityLimits.lostPermissionSeconds * 1000;
const lostAt = new Map<string, number>();

// One noted later than now is of a clock that was ahead: it excuses nobody (S11).
const isRecent = (at: number | undefined, now: Date): boolean => {
  if (at === undefined) return false;
  const passed = now.getTime() - at;
  return passed >= 0 && passed < windowMs;
};

const forgetOld = (now: Date): void => {
  for (const [key, at] of lostAt) if (!isRecent(at, now)) lostAt.delete(key);
};

const note = async (db: Kysely<Database>, { userIds, before, now }: Change): Promise<void> => {
  forgetOld(now);
  const common = [...before].filter((id) => !accessSetup.catalog.exclusive.has(id));
  for (const userId of userIds) {
    const held = await permissionsOf(db, userId, accessSetup);
    const lost = common.filter((id) => !held.has(id));
    lost.forEach((id) => lostAt.set(`${userId}|${id}`, now.getTime()));
  }
};

const has = (userId: string, ids: readonly PermissionId[], now: Date): boolean =>
  ids.some((id) => isRecent(lostAt.get(`${userId}|${id}`), now));

export const lostPermissions = { note, has };
