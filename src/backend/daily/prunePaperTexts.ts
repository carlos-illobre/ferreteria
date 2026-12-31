// RF-VE-17, ADR-0037: once a day, what was remembered of the texts of the notebook and nobody used in two years is forgotten, only by a
// clock that is sure (sureNow, RNF-33); and past the most kept, the ones used longest ago.
import { businessDay } from "@backend/app/businessDay";
import { sureNow } from "@backend/app/sureNow";
import { addDays } from "@modules/es-ar/shared/addDays";
import { securityLimits } from "@shared/security/securityLimits";
import type { DailyTask } from "./runDailyTasks";

const keptDays = 730;

export const dailyTask: DailyTask = async ({ db, clock }) => {
  const now = clock();
  const extra = db
    .selectFrom("paper_text")
    .select("text")
    .orderBy("last_day", "desc")
    .orderBy("text")
    // SQLite takes no offset without a limit.
    .limit(1_000_000)
    .offset(securityLimits.paperTextsKept);
  await db.deleteFrom("paper_text").where("text", "in", extra).execute();
  const sure = await sureNow(db, now, keptDays);
  if (!sure) return;
  const before = addDays(businessDay(sure), -keptDays);
  await db.deleteFrom("paper_text").where("last_day", "<", before).execute();
};
