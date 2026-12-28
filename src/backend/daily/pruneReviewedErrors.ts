// RF-AN-10, ADR-0052 §3, ADR-0037: once a day, after its first request was answered, the application's errors reviewed
// longer ago than the years of Administración (errorYears) are deleted until none is left, 1000 per statement,
// yielding between them so other requests are not held. Which kinds: the ones that declare it (isPrunedOnceReviewed).
// S4 SRV-15: only once the days run vouch for the clock (daysFollow), never after a restore or a jump of the clock.
import type { Kysely } from "kysely";
import { pruneReviewed } from "@modules/anomalies/server/pruneReviewed";
import { paramCatalog } from "@shared/admin/paramCatalog";
import { isParamInRange } from "@shared/admin/paramValue";
import { anomalySetup } from "@backend/app/anomalies";
import { yieldTurn } from "@backend/app/auditChainTurn";
import { daysFollow } from "@backend/app/daysFollow";
import { readParams } from "@backend/app/readParams";
import type { Database } from "@backend/db/schema";
import type { DailyTask } from "./runDailyTasks";

const perBatch = 1000;
const yearDays = 365;

// One stored outside its range (written outside the app) counts as the initial; a fraction, as the whole year after.
const yearsKept = async (db: Kysely<Database>): Promise<number> => {
  const years = (await readParams(db)).errorYears / 10_000;
  return isParamInRange(paramCatalog.errorYears, years) ? Math.ceil(years) : paramCatalog.errorYears.initial;
};

export const dailyTask: DailyTask = async ({ db, clock }) => {
  const now = clock();
  if ((await daysFollow(db, now, yearDays)) !== "close") return;
  const cut = new Date(now);
  cut.setUTCFullYear(cut.getUTCFullYear() - (await yearsKept(db)));
  const limits = { before: cut.toISOString(), max: perBatch };
  for (let batch = perBatch; batch === perBatch; await yieldTurn())
    batch = await pruneReviewed(db, anomalySetup, limits);
};
