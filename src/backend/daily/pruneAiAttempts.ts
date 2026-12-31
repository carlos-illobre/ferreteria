// RF-CF-29, ADR-0037: once a day, the attempts to read a photo from more than a year ago are deleted: a year compares
// a model with the one before and the same season. Only by a clock that is sure (sureNow, RNF-33).
import { sureNow } from "@backend/app/sureNow";
import type { DailyTask } from "./runDailyTasks";

const keptDays = 365;

export const dailyTask: DailyTask = async ({ db, clock }) => {
  const sure = await sureNow(db, clock(), keptDays);
  if (!sure) return;
  const before = new Date(sure.getTime() - keptDays * 86_400_000).toISOString();
  await db.deleteFrom("ai_attempt").where("created_at", "<", before).execute();
};
