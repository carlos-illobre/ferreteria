// Avisos por permiso (ADR-0047 §9, ADR-0056 §2): the notices a person sees at the places of one screen, newest first:
// those of the kinds whose permission they hold and whose place the screen asks for, less than noticeDays old (read from param, counted when read: nothing removes them), with
// the date as a person reads it. The rest never leave the server.
import type { Kysely } from "kysely";
import type { PermissionId } from "@modules/access/shared/types";
import { clampNoticeDays } from "@modules/notices/shared/clampNoticeDays";
import { listNotices } from "@modules/notices/server/listNotices";
import type { NoticeSetup } from "@modules/notices/server/noticeSetup";
import type { NoticeKindDeclaration } from "@modules/notices/shared/types";
import { noticeDays } from "@shared/notices/noticeDays";
import type { NoticePlace, PermissionNotice } from "@shared/notices/types";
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

// Any place of NoticePlace may be asked for, also one no kind shows at yet.
const setup: NoticeSetup<Readonly<Record<string, NoticeKindDeclaration<NoticePlace>>>> = noticeSetup;

export const noticesOf = async (
  db: Kysely<Database>,
  {
    permissions,
    now,
    places,
  }: { permissions: ReadonlySet<PermissionId>; now: Date; places: readonly NoticePlace[] },
): Promise<PermissionNotice[]> => {
  const notices = await listNotices(noticesDb(db), setup, {
    viewer: { can: (permission) => permissions.has(permission) },
    now,
    places,
    days: await daysShown(db),
  });
  return notices.map(({ id, place, text, createdAt }) => ({
    id,
    place,
    text,
    when: whenText(new Date(createdAt), now),
  }));
};
