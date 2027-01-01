// RF-EM-07, RF-US-19: who may see a report, and so edit it and write under it: whoever sent it, and who reviews them
// («Sugerencias»). Anybody else gets 403 no_permission.
import type { Context } from "hono";
import type { Kysely, Selectable } from "kysely";
import { requirePermission } from "@modules/access/server/requirePermission";
import { ApiError } from "@modules/request-guard/server/apiError";
import { accessSetup } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import type { Database } from "@backend/db/schema";

export type ReportRow = Selectable<Database["feedback_report"]>;

export const mustSeeReport = async (
  c: Context<AppEnv>,
  db: Kysely<Database>,
  reportId: string,
): Promise<ReportRow> => {
  const report = await db
    .selectFrom("feedback_report")
    .selectAll()
    .where("id", "=", reportId)
    .executeTakeFirst();
  if (!report) throw new ApiError(404, "report_not_found", "The report does not exist.");
  const { permissions, session } = c.var;
  if (report.user_id !== session.userId)
    requirePermission(accessSetup, { userId: session.userId, permissions }, "feedback.manage");
  return report;
};
