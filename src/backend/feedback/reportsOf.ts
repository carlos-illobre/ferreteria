// The reports as Sugerencias shows them to one person (CU-17, RF-EM-03, RF-EM-05 to RF-EM-08): who by e-mail, when in
// words, each capture by the address the server serves it from (ADR-0026 §6), its last edit, its comments and whether it
// has something new for them. Newest first; the screen puts pending ones first.
import type { Kysely, Selectable } from "kysely";
import type { Database } from "@backend/db/schema";
import type { Report, ReportComment, ReportEdit } from "@shared/feedback/types";
import { shownName } from "@backend/app/shownName";
import { whenText } from "@backend/app/whenText";

export interface ReportsAsked {
  now: Date;
  // Who asks.
  userId: string;
  // Only the ones they sent, or only this one; every one without.
  isOnlyOwn?: boolean;
  id?: string;
}

type Row<Table extends keyof Database> = Selectable<Database[Table]>;
type Named = { name: string | null };

// What goes with the reports, each list in its order.
interface Parts {
  shots: Row<"feedback_shot">[];
  comments: (Row<"feedback_comment"> & Named)[];
  edits: (Row<"feedback_edit"> & Named)[];
  seen: Row<"feedback_seen">[];
}

const partsOf = async (db: Kysely<Database>, ids: string[], userId: string): Promise<Parts> => ({
  shots: await db
    .selectFrom("feedback_shot")
    .selectAll()
    .where("report_id", "in", ids)
    .orderBy("position")
    .execute(),
  comments: await db
    .selectFrom("feedback_comment")
    .innerJoin("authorized_user", "authorized_user.id", "feedback_comment.user_id")
    .selectAll("feedback_comment")
    .select("authorized_user.name")
    .where("report_id", "in", ids)
    .orderBy("turn")
    .execute(),
  edits: await db
    .selectFrom("feedback_edit")
    .innerJoin("authorized_user", "authorized_user.id", "feedback_edit.user_id")
    .selectAll("feedback_edit")
    .select("authorized_user.name")
    .where("report_id", "in", ids)
    .execute(),
  seen: await db
    .selectFrom("feedback_seen")
    .selectAll()
    .where("report_id", "in", ids)
    .where("user_id", "=", userId)
    .execute(),
});

const commentOf = (row: Parts["comments"][number], { now, userId }: ReportsAsked): ReportComment => ({
  id: row.id,
  who: shownName(row.name),
  when: whenText(new Date(row.created_at), now),
  text: row.text,
  isMine: row.user_id === userId,
  isEdited: row.edited_at !== null,
});

const originalOf = (
  { kind, message }: Row<"feedback_report">,
  { original_kind, original_message }: Row<"feedback_edit">,
): ReportEdit["original"] =>
  kind === original_kind && message === original_message
    ? null
    : { kind: original_kind, message: original_message };

const editOf = (
  report: Row<"feedback_report">,
  edit: Parts["edits"][number] | undefined,
  now: Date,
): Pick<Report, "version" | "edit"> => {
  if (!edit) return { version: 0, edit: null };
  const when = whenText(new Date(edit.edited_at), now);
  return {
    version: edit.version,
    edit: { who: shownName(edit.name), when, original: originalOf(report, edit) },
  };
};

const reportOf = (
  row: Row<"feedback_report"> & { email: string },
  parts: Parts,
  asked: ReportsAsked,
): Report => {
  const isOfIt = ({ report_id }: { report_id: string }): boolean => report_id === row.id;
  const comments = parts.comments.filter(isOfIt);
  const edit = parts.edits.find(isOfIt);
  const seen = parts.seen.find(isOfIt)?.turn ?? 0;
  const news = [...comments, ...(edit ? [edit] : [])];
  return {
    id: row.id,
    kind: row.kind,
    state: row.state,
    message: row.message,
    from: row.from_title,
    fromPath: row.from_path,
    who: row.email,
    when: whenText(new Date(row.created_at), asked.now),
    shots: parts.shots
      .filter(isOfIt)
      .map(({ name, file_hash }) => ({ name, url: `/api/files/${file_hash}.webp` })),
    ...editOf(row, edit, asked.now),
    comments: comments.map((comment) => commentOf(comment, asked)),
    hasNews: news.some(({ turn, user_id }) => turn > seen && user_id !== asked.userId),
  };
};

export const reportsOf = async (db: Kysely<Database>, asked: ReportsAsked): Promise<Report[]> => {
  let reports = db
    .selectFrom("feedback_report")
    .innerJoin("authorized_user", "authorized_user.id", "feedback_report.user_id")
    .selectAll("feedback_report")
    .select("authorized_user.email");
  if (asked.isOnlyOwn) reports = reports.where("feedback_report.user_id", "=", asked.userId);
  if (asked.id !== undefined) reports = reports.where("feedback_report.id", "=", asked.id);
  const rows = await reports.orderBy("feedback_report.created_at", "desc").execute();
  if (!rows.length) return [];
  const ids = rows.map(({ id }) => id);
  const parts = await partsOf(db, ids, asked.userId);
  return rows.map((row) => reportOf(row, parts, asked));
};
