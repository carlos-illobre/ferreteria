// Avisos por permiso (ADR-0047 §9): the notices a person sees, newest first: those of the kinds whose permission
// they hold, less than noticeDays old (counted when read: nothing removes them). The rest never leave the server.
import * as v from "valibot";
import type { Kysely } from "kysely";
import type { PermissionId } from "@modules/access/shared/types";
import { noticeDays, noticeDaysOf } from "@shared/notices/noticeDays";
import { noticeKinds } from "@shared/notices/noticeKinds";
import type { PermissionNotice } from "@shared/notices/types";
import type { Database } from "@backend/db/schema";
import { whenText } from "./whenText";

type Row = Database["permission_notice"];

const DAY_MS = 86_400_000;

const daysShown = async (db: Kysely<Database>): Promise<number> => {
  const row = await db
    .selectFrom("param")
    .select("value_e4")
    .where("id", "=", noticeDays.id)
    .executeTakeFirst();
  return noticeDaysOf(row && row.value_e4 / 10_000);
};

const isKind = (kind: string): kind is keyof typeof noticeKinds => Object.hasOwn(noticeKinds, kind);

// A row of a kind this person may see, as the screen shows it; null otherwise (or with parameters out of shape).
const shown = (row: Row, { permissions, now }: { permissions: ReadonlySet<PermissionId>; now: Date }) => {
  if (!isKind(row.kind)) return null;
  const kind = noticeKinds[row.kind];
  const params = v.safeParse(kind.params, JSON.parse(row.params));
  if (!permissions.has(kind.permission) || !params.success) return null;
  return {
    id: row.id,
    place: kind.place,
    text: kind.text(params.output),
    when: whenText(new Date(row.created_at), now),
  };
};

export const noticesOf = async (
  db: Kysely<Database>,
  { permissions, now }: { permissions: ReadonlySet<PermissionId>; now: Date },
): Promise<PermissionNotice[]> => {
  const since = new Date(now.getTime() - (await daysShown(db)) * DAY_MS).toISOString();
  const rows = await db
    .selectFrom("permission_notice")
    .selectAll()
    .where("created_at", ">", since)
    .orderBy("created_at", "desc")
    .orderBy("id", "desc")
    .execute();
  return rows.flatMap((row) => shown(row, { permissions, now }) ?? []);
};
