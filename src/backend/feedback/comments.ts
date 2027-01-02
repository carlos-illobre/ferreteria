// RF-EM-05: the conversation under a report: anyone who sees it writes; each comment is corrected and deleted only by who
// wrote it. Each answers the report as it stays, with what the others wrote meanwhile.
import type { Context } from "hono";
import type { Transaction } from "kysely";
import type { AppEnv } from "@backend/app/appEnv";
import { newId } from "@backend/app/newId";
import { nextNumber } from "@backend/app/nextNumber";
import type { Database } from "@backend/db/schema";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AddComment, EditComment, Report } from "@shared/feedback/types";
import { securityLimits } from "@shared/security/securityLimits";
import { mustSeeReport } from "./mustSeeReport";
import { reportSeen } from "./seeReport";

type Trx = Transaction<Database>;

const mustFit = async (trx: Trx, reportId: string): Promise<void> => {
  const { count } = await trx
    .selectFrom("feedback_comment")
    .select((eb) => eb.fn.countAll<number>().as("count"))
    .where("report_id", "=", reportId)
    .executeTakeFirstOrThrow();
  if (count >= securityLimits.commentsPerReport)
    throw new ApiError(409, "too_many_comments", "The report has as many comments as allowed.");
};

export const addComment = (c: Context<AppEnv>, { reportId, text }: AddComment): Promise<Report> =>
  c.var.db.transaction().execute(async (trx) => {
    await mustSeeReport(c, trx, reportId);
    await mustFit(trx, reportId);
    const now = c.var.clock();
    await trx
      .insertInto("feedback_comment")
      .values({
        id: newId(now),
        report_id: reportId,
        user_id: c.var.session.userId,
        text,
        created_at: now.toISOString(),
        edited_at: null,
        turn: await nextNumber(trx, "feedback"),
      })
      .execute();
    return reportSeen(c, trx, reportId);
  });

// The report of a comment of their own; one they wrote where they no longer see is no longer theirs to touch.
const ownCommentReport = async (c: Context<AppEnv>, trx: Trx, commentId: string): Promise<string> => {
  const comment = await trx
    .selectFrom("feedback_comment")
    .select(["report_id", "user_id"])
    .where("id", "=", commentId)
    .executeTakeFirst();
  if (!comment) throw new ApiError(404, "comment_not_found", "The comment does not exist.");
  await mustSeeReport(c, trx, comment.report_id);
  if (comment.user_id !== c.var.session.userId)
    throw new ApiError(403, "comment_not_own", "Only who wrote it changes a comment.");
  return comment.report_id;
};

export const editComment = (c: Context<AppEnv>, { commentId, text }: EditComment): Promise<Report> =>
  c.var.db.transaction().execute(async (trx) => {
    const reportId = await ownCommentReport(c, trx, commentId);
    await trx
      .updateTable("feedback_comment")
      .set({ text, edited_at: c.var.clock().toISOString() })
      .where("id", "=", commentId)
      .where("text", "!=", text)
      .execute();
    return reportSeen(c, trx, reportId);
  });

export const deleteComment = (c: Context<AppEnv>, commentId: string): Promise<Report> =>
  c.var.db.transaction().execute(async (trx) => {
    const reportId = await ownCommentReport(c, trx, commentId);
    await trx.deleteFrom("feedback_comment").where("id", "=", commentId).execute();
    return reportSeen(c, trx, reportId);
  });
