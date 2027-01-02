// RF-EM-06: whoever sent a report, or who reviews them, changes its kind, its message and its captures. The first edit keeps
// what it said when it was sent. Over somebody else's edit it does not save (409 report_changed): they read it first. A
// capture taken out goes with the daily sweep (ADR-0026 §7).
import type { Context } from "hono";
import type { Transaction } from "kysely";
import type { AppEnv } from "@backend/app/appEnv";
import { nextNumber } from "@backend/app/nextNumber";
import type { Database } from "@backend/db/schema";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { EditReport, Report } from "@shared/feedback/types";
import { mustSeeReport, type ReportRow } from "./mustSeeReport";
import { reportSeen } from "./seeReport";
import { shotRows } from "./shotRows";
import { shotUploads } from "./shotUploads";

type Trx = Transaction<Database>;
type Shots = EditReport["shots"];

const shotsNow = async (trx: Trx, reportId: string): Promise<Shots> => {
  const rows = await trx
    .selectFrom("feedback_shot")
    .select(["name", "file_hash"])
    .where("report_id", "=", reportId)
    .orderBy("position")
    .execute();
  return rows.map(({ name, file_hash }) => ({ name, file: `${file_hash}.webp` }));
};

const textOf = (shots: Shots): string => JSON.stringify(shots.map(({ name, file }) => [name, file]));

// Whether the captures changed; one that was not in the report has to be the person's own upload.
const shotsChange = (c: Context<AppEnv>, now: Shots, next: Shots): boolean => {
  const had = new Set(now.map(({ file }) => file));
  shotUploads.mustBeOwn(
    c,
    next.map(({ file }) => file).filter((file) => !had.has(file)),
  );
  return textOf(now) !== textOf(next);
};

const mustBeAsRead = async (trx: Trx, { reportId, version }: EditReport): Promise<void> => {
  const edit = await trx
    .selectFrom("feedback_edit")
    .select("version")
    .where("report_id", "=", reportId)
    .executeTakeFirst();
  if ((edit?.version ?? 0) !== version)
    throw new ApiError(409, "report_changed", "Somebody else edited the report meanwhile.");
};

const noteEdit = async (c: Context<AppEnv>, trx: Trx, before: ReportRow): Promise<void> => {
  const last = {
    user_id: c.var.session.userId,
    edited_at: c.var.clock().toISOString(),
    turn: await nextNumber(trx, "feedback"),
  };
  await trx
    .insertInto("feedback_edit")
    .values({
      report_id: before.id,
      version: 1,
      original_kind: before.kind,
      original_message: before.message,
      ...last,
    })
    .onConflict((edit) =>
      edit
        .column("report_id")
        .doUpdateSet((eb) => ({ ...last, version: eb("feedback_edit.version", "+", 1) })),
    )
    .execute();
};

// Each answers whether it changed anything.
const putWords = async (trx: Trx, before: ReportRow, { kind, message }: EditReport): Promise<boolean> => {
  if (before.kind === kind && before.message === message) return false;
  await trx.updateTable("feedback_report").set({ kind, message }).where("id", "=", before.id).execute();
  return true;
};

const putShots = async (c: Context<AppEnv>, trx: Trx, { reportId, shots }: EditReport): Promise<boolean> => {
  if (!shotsChange(c, await shotsNow(trx, reportId), shots)) return false;
  await trx.deleteFrom("feedback_shot").where("report_id", "=", reportId).execute();
  if (shots.length) await trx.insertInto("feedback_shot").values(shotRows(reportId, shots)).execute();
  return true;
};

export const editReport = (c: Context<AppEnv>, edit: EditReport): Promise<Report> =>
  c.var.db.transaction().execute(async (trx) => {
    const before = await mustSeeReport(c, trx, edit.reportId);
    await mustBeAsRead(trx, edit);
    const changes = [await putWords(trx, before, edit), await putShots(c, trx, edit)];
    if (changes.includes(true)) await noteEdit(c, trx, before);
    return reportSeen(c, trx, edit.reportId);
  });
