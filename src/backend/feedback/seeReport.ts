// RF-EM-08: the report as it is now, for the person who has it on screen: what it says is no longer new for them. In one
// transaction, so what arrives meanwhile stays new.
import type { Context } from "hono";
import type { Transaction } from "kysely";
import type { AppEnv } from "@backend/app/appEnv";
import type { Database } from "@backend/db/schema";
import type { Report } from "@shared/feedback/types";
import { mustSeeReport } from "./mustSeeReport";
import { reportsOf } from "./reportsOf";

const lastTurn = async (trx: Transaction<Database>, reportId: string): Promise<number> => {
  const comment = await trx
    .selectFrom("feedback_comment")
    .select("turn")
    .where("report_id", "=", reportId)
    .orderBy("turn", "desc")
    .executeTakeFirst();
  const edit = await trx
    .selectFrom("feedback_edit")
    .select("turn")
    .where("report_id", "=", reportId)
    .executeTakeFirst();
  return Math.max(comment?.turn ?? 0, edit?.turn ?? 0);
};

// After whatever the same transaction did to it.
export const reportSeen = async (
  c: Context<AppEnv>,
  trx: Transaction<Database>,
  reportId: string,
): Promise<Report> => {
  const { userId } = c.var.session;
  const turn = await lastTurn(trx, reportId);
  await trx
    .insertInto("feedback_seen")
    .values({ report_id: reportId, user_id: userId, turn })
    .onConflict((seen) => seen.columns(["report_id", "user_id"]).doUpdateSet({ turn }))
    .execute();
  const [report] = await reportsOf(trx, { now: c.var.clock(), userId, id: reportId });
  return report as Report;
};

export const seeReport = (c: Context<AppEnv>, reportId: string): Promise<Report> =>
  c.var.db.transaction().execute(async (trx) => {
    await mustSeeReport(c, trx, reportId);
    return reportSeen(c, trx, reportId);
  });
