// Avisos por permiso (ADR-0047 §9, ADR-0056 §2): the notices a person sees, newest first: those of the kinds whose
// permission they hold, less than noticeDays old (read from param, counted when read: nothing removes them), with
// the date as a person reads it. The rest never leave the server.
import type { Kysely } from "kysely";
import type { PermissionId } from "@modules/access/shared/types";
import { clampNoticeDays } from "@modules/notices/shared/clampNoticeDays";
import { listNotices } from "@modules/notices/server/listNotices";
import { noticeDays } from "@shared/notices/noticeDays";
import type { PermissionNotice } from "@shared/notices/types";
import type { Database } from "@backend/db/schema";
import { noticeSetup, noticesDb } from "./notices";
import { whenText } from "./whenText";

const daysShown = async (db: Kysely<Database>): Promise<number> => {
  const row = await db
    .selectFrom("param")
    .select("value_e4")
    .where("id", "=", noticeDays.id)
    .executeTakeFirst();
  return clampNoticeDays(row && row.value_e4 / 10_000, noticeDays);
};

export const noticesOf = async (
  db: Kysely<Database>,
  { permissions, now }: { permissions: ReadonlySet<PermissionId>; now: Date },
): Promise<PermissionNotice[]> => {
  const notices = await listNotices(noticesDb(db), noticeSetup, {
    viewer: { can: (permission) => permissions.has(permission) },
    now,
    days: await daysShown(db),
  });
  return notices.map(({ id, place, text, createdAt }) => ({
    id,
    place,
    text,
    when: whenText(new Date(createdAt), now),
  }));
};
