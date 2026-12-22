// Avisos por permiso (ADR-0047 §9, ADR-0056 §2): the notices a person sees, newest first: those of the kinds whose
// permission they hold, less than noticeDays old (securityLimits, counted when read: nothing removes them), with
// the date as a person reads it. The rest never leave the server.
import type { Kysely } from "kysely";
import type { PermissionId } from "@modules/access/shared/types";
import { listNotices } from "@modules/notices/server/listNotices";
import type { PermissionNotice } from "@shared/notices/types";
import { securityLimits } from "@shared/security/securityLimits";
import type { Database } from "@backend/db/schema";
import { noticeSetup, noticesDb } from "./notices";
import { whenText } from "./whenText";

export const noticesOf = async (
  db: Kysely<Database>,
  { permissions, now }: { permissions: ReadonlySet<PermissionId>; now: Date },
): Promise<PermissionNotice[]> => {
  const notices = await listNotices(noticesDb(db), noticeSetup, {
    viewer: { can: (permission) => permissions.has(permission) },
    now,
    days: securityLimits.noticeDays,
  });
  return notices.map(({ id, place, text, createdAt }) => ({
    id,
    place,
    text,
    when: whenText(new Date(createdAt), now),
  }));
};
