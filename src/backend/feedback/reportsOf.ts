// The reports as Sugerencias shows them (CU-17, RF-EM-03): who by e-mail, when in words and each capture by
// the address the server serves it from (ADR-0026 §6). Newest first; the screen puts pending ones first.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { Report } from "@shared/feedback/types";
import { whenText } from "@backend/app/whenText";

// Only reports with these ids; all of them without.
export const reportsOf = async (db: Kysely<Database>, now: Date, ids?: string[]): Promise<Report[]> => {
  let reports = db
    .selectFrom("feedback_report")
    .innerJoin("authorized_user", "authorized_user.id", "feedback_report.user_id")
    .selectAll("feedback_report")
    .select("authorized_user.email");
  if (ids) reports = reports.where("feedback_report.id", "in", ids);
  const rows = await reports.orderBy("feedback_report.created_at", "desc").execute();
  if (!rows.length) return [];
  const shots = await db
    .selectFrom("feedback_shot")
    .selectAll()
    .where(
      "report_id",
      "in",
      rows.map(({ id }) => id),
    )
    .orderBy("position")
    .execute();
  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    state: row.state,
    message: row.message,
    from: row.from_title,
    fromPath: row.from_path,
    who: row.email,
    when: whenText(new Date(row.created_at), now),
    shots: shots
      .filter((shot) => shot.report_id === row.id)
      .map((shot) => ({ name: shot.name, url: `/api/files/${shot.file_hash}.webp` })),
  }));
};
