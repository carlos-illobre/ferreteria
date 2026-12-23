// Avisos por permiso (ADR-0047 §9, ADR-0056 §2): the notices a person sees at the places of one screen, newest first:
// those of the kinds whose permission they hold and whose place the screen asks for, less than noticeDays old
// (securityLimits, counted when read: nothing removes them), with
// the date as a person reads it. The rest never leave the server.
import type { Kysely } from "kysely";
import type { PermissionId } from "@modules/access/shared/types";
import { listNotices } from "@modules/notices/server/listNotices";
import type { NoticeSetup } from "@modules/notices/server/noticeSetup";
import type { NoticeKindDeclaration } from "@modules/notices/shared/types";
import type { NoticePlace, PermissionNotice } from "@shared/notices/types";
import { securityLimits } from "@shared/security/securityLimits";
import type { Database } from "@backend/db/schema";
import { noticeSetup, noticesDb } from "./notices";
import { whenText } from "./whenText";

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
    days: securityLimits.noticeDays,
  });
  return notices.map(({ id, place, text, createdAt }) => ({
    id,
    place,
    text,
    when: whenText(new Date(createdAt), now),
  }));
};
