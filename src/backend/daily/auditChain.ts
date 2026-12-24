// RF-AU-13, ADR-0050 §5 and §6, ADR-0037: every N days (the number of Administración, RF-AU-16), once a day's first
// request was answered, the whole chain of the activity is checked again. An entry that does not match opens
// «Registro cambiado por fuera de la aplicación», once per entry it stops matching from, for whoever holds
// «Anomalías de seguridad». The last check is remembered in param (audit.chainChecked, when and how many). Like
// everything the system does, it leaves no activity (RF-AU-02). It runs before the pruning (dailyTasks in order),
// never at once with it: a prune in the middle of a check would show as a broken link.
import { verifyChain } from "@modules/audit/server/verifyChain";
import { daysBetween } from "@modules/es-ar/shared/daysBetween";
import { toE4 } from "@shared/units/toE4";
import { keepingState } from "@backend/app/auditKeeping";
import { businessDay } from "@backend/app/businessDay";
import { openAnomaly } from "@backend/app/openAnomaly";
import type { DailyTask } from "./runDailyTasks";

const checkedParam = "audit.chainChecked";

export const dailyTask: DailyTask = async ({ db, clock }) => {
  const now = clock();
  const { checkDays } = await keepingState(db, now);
  const last = await db
    .selectFrom("param")
    .select("updated_at")
    .where("id", "=", checkedParam)
    .executeTakeFirst();
  const today = businessDay(now);
  if (last !== undefined && daysBetween(businessDay(new Date(last.updated_at)), today) < checkDays) return;
  const { checked, brokenAt } = await verifyChain(db);
  const row = { value_e4: toE4(checked), updated_at: now.toISOString() };
  await db
    .insertInto("param")
    .values({ id: checkedParam, ...row })
    .onConflict((conflict) => conflict.column("id").doUpdateSet(row))
    .execute();
  if (brokenAt === null) return;
  const data = { seq: brokenAt.seq, at: brokenAt.at };
  await openAnomaly(db, {
    type: "auditChainBroken",
    data,
    key: String(brokenAt.seq),
    subject: "Actividad",
    originId: null,
    userId: null,
    now,
  });
};
