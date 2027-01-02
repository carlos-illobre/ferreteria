// RF-EM-01: saves a report with who sent it, when and from which screen, Pending, with its captures in order.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { newId } from "@backend/app/newId";
import type { Report, SendReport } from "@shared/feedback/types";
import { reportsOf } from "./reportsOf";
import { shotRows } from "./shotRows";
import { shotUploads } from "./shotUploads";

export const sendReport = async (c: Context<AppEnv>, report: SendReport): Promise<Report> => {
  const { db, clock, session } = c.var;
  const now = clock();
  const id = newId(now);
  shotUploads.mustBeOwn(
    c,
    report.shots.map(({ file }) => file),
  );
  await db.transaction().execute(async (trx) => {
    await trx
      .insertInto("feedback_report")
      .values({
        id,
        kind: report.kind,
        state: "open",
        message: report.message,
        from_title: report.from,
        from_path: report.fromPath,
        user_id: session.userId,
        created_at: now.toISOString(),
      })
      .execute();
    if (report.shots.length)
      await trx.insertInto("feedback_shot").values(shotRows(id, report.shots)).execute();
  });
  const [sent] = await reportsOf(db, { now, userId: session.userId, id });
  return sent as Report;
};
