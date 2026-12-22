// The notices a person sees (ADR-0056 §2, ADR-0047 §9): only the rows of the kinds whose permission they hold (and
// of the places asked for), newer than the days given, newest first. Rows with parameters out of shape are skipped.
// Nothing removes rows: the age is counted when read. What a person may not see never leaves the server.
import * as v from "valibot";
import type { Kysely } from "kysely";
import type {
  NoticeKindDeclaration,
  NoticeKinds,
  NoticePlaceOf,
  NoticeViewer,
  ShownNotice,
} from "../shared/types";
import type { NoticeSetup } from "./noticeSetup";
import type { NoticesTables } from "./tables";

type Row = NoticesTables["permission_notice"];

interface Reading<P extends string> {
  viewer: NoticeViewer;
  now: Date;
  days: number;
  places?: readonly P[];
}

const DAY_MS = 86_400_000;

const parsed = (params: string): unknown => {
  try {
    return JSON.parse(params);
  } catch {
    return undefined;
  }
};

// The row as the server sends it, or nothing when its parameters do not fit its kind.
const shown = <P extends string>(row: Row, kind: NoticeKindDeclaration<P>): ShownNotice<P>[] => {
  const params = v.safeParse(kind.params, parsed(row.params));
  if (!params.success) return [];
  return [
    {
      id: row.id,
      kind: row.kind,
      place: kind.place,
      text: kind.text(params.output),
      createdAt: row.created_at,
    },
  ];
};

export const listNotices = async <Kinds extends NoticeKinds>(
  db: Kysely<NoticesTables>,
  { kinds }: NoticeSetup<Kinds>,
  { viewer, now, days, places }: Reading<NoticePlaceOf<Kinds>>,
): Promise<ShownNotice<NoticePlaceOf<Kinds>>[]> => {
  const visible = new Map(
    Object.entries(kinds).filter(
      ([, kind]) => viewer.can(kind.permission) && (places === undefined || places.includes(kind.place)),
    ) as [string, NoticeKindDeclaration<NoticePlaceOf<Kinds>>][],
  );
  if (visible.size === 0) return [];
  const rows = await db
    .selectFrom("permission_notice")
    .selectAll()
    .where("kind", "in", [...visible.keys()])
    .where("created_at", ">", new Date(now.getTime() - days * DAY_MS).toISOString())
    .orderBy("created_at", "desc")
    .orderBy("id", "desc")
    .execute();
  // The query brought only visible kinds.
  return rows.flatMap((row) =>
    shown(row, visible.get(row.kind) as NoticeKindDeclaration<NoticePlaceOf<Kinds>>),
  );
};
