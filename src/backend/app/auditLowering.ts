// A lowering of the years the activity is kept, and its notice (RF-AU-15, ADR-0050 §7). Only the latest lowering has a
// notice: one undone, or replaced by another, takes its notice away (S4 UI-8). A database that comes without the days it
// ran (a restored copy) counts a waiting lowering's days again from now and tells it again, so nothing is deleted
// sooner than a notice everyone can still read says (S4 SRV-15).
import type { Kysely } from "kysely";
import { loweringDays } from "@shared/audit/auditSettings";
import type { Database } from "@backend/db/schema";
import { keepingParams, keepingState } from "./auditKeeping";
import { dayWords } from "./dayWords";
import { openNotice } from "./openNotice";

const dayMs = 24 * 60 * 60 * 1000;

export const dropLoweringNotices = async (db: Kysely<Database>): Promise<void> => {
  await db.deleteFrom("permission_notice").where("kind", "=", "auditKeepingLowered").execute();
};

export const noticeLowering = async (
  db: Kysely<Database>,
  { before, after, now }: { before: number; after: number; now: Date },
): Promise<void> => {
  await dropLoweringNotices(db);
  const since = dayWords(new Date(now.getTime() + loweringDays * dayMs), now);
  await openNotice(db, { kind: "auditKeepingLowered", params: { before, after, since }, now });
};

export const restartLowering = async (db: Kysely<Database>, now: Date): Promise<void> => {
  const { years, yearsBefore } = await keepingState(db, now);
  if (yearsBefore === null || years >= yearsBefore) return;
  await db
    .updateTable("param")
    .set({ updated_at: now.toISOString() })
    .where("id", "=", keepingParams.years)
    .execute();
  await noticeLowering(db, { before: yearsBefore, after: years, now });
};
