// RF-EM-01: saves a report with who sent it, when and from which screen, Pending, with its captures in order.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { newId } from "@backend/app/newId";
import type { Report, SendReport } from "@shared/feedback/types";
import { reportsOf } from "./reportsOf";

export const sendReport = async (c: Context<AppEnv>, report: SendReport): Promise<Report> => {
  const { db, clock, session } = c.var;
  const now = clock();
  const id = newId(now);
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
    if (!report.shots.length) return;
    const shots = report.shots.map(({ name, file }, position) => ({
      report_id: id,
      position,
      name,
      file_hash: file.slice(0, -".webp".length),
    }));
    await trx.insertInto("feedback_shot").values(shots).execute();
  });
  const [sent] = await reportsOf(db, now, [id]);
  return sent as Report;
};
