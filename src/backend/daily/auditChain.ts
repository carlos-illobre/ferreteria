// RF-AU-13, ADR-0050 §5 and §6, ADR-0037: every N days (the number of Administración, RF-AU-16), once a day's first
// request was answered, the whole chain of the activity is checked again. An entry that does not match opens
// «Registro cambiado por fuera de la aplicación», once per entry it stops matching from, for whoever holds
// «Anomalías de seguridad». The last check is remembered in audit_chain_check (when and how many). Like
// everything the system does, it leaves no activity (RF-AU-02). It runs before the pruning (dailyTasks in order),
// never at once with it: a prune in the middle of a check would show as a broken link.
import { verifyChain } from "@modules/audit/server/verifyChain";
import { daysBetween } from "@modules/es-ar/shared/daysBetween";
import { keepingState } from "@backend/app/auditKeeping";
import { businessDay } from "@backend/app/businessDay";
import { openAnomaly } from "@backend/app/openAnomaly";
import type { DailyTask } from "./runDailyTasks";

const id = "chain";

export const dailyTask: DailyTask = async ({ db, clock }) => {
  const now = clock();
  const { checkDays } = await keepingState(db, now);
  const last = await db
    .selectFrom("audit_chain_check")
    .select("checked_at")
    .where("id", "=", id)
    .executeTakeFirst();
  const today = businessDay(now);
  if (last !== undefined && daysBetween(businessDay(new Date(last.checked_at)), today) < checkDays) return;
  const { checked, brokenAt } = await verifyChain(db);
  const done = { checked_at: now.toISOString(), checked };
  await db
    .insertInto("audit_chain_check")
    .values({ id, ...done })
    .onConflict((conflict) => conflict.column("id").doUpdateSet(done))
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
