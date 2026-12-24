// RF-AU-13, ADR-0050 §5 and §6, ADR-0037: every N days (the number of Administración, RF-AU-16), once a day's first
// request was answered, the whole chain of the activity is checked again (checkChain: also what the app already knew
// of it). Each entry that does not match opens «Registro cambiado por fuera de la aplicación», once per entry, for
// whoever holds «Anomalías de seguridad»: a later change after the first one too (S4 SRV-7). The anomalies are opened
// before the check is remembered, so if opening one fails the check runs again with the next request (S4 SRV-8). A last
// check dated in the future counts as none (S4 SRV-6). Like everything the system does, it leaves no activity
// (RF-AU-02). It never runs at once with the pruning (auditChainTurn).
import { daysBetween } from "@modules/es-ar/shared/daysBetween";
import { checkChain, knownId, readKnown } from "@backend/app/auditChainCheck";
import { keepingState } from "@backend/app/auditKeeping";
import { businessDay } from "@backend/app/businessDay";
import { openAnomaly } from "@backend/app/openAnomaly";
import type { DailyTask } from "./runDailyTasks";

const isDue = (checkedAt: string, now: Date, checkDays: number): boolean =>
  checkedAt > now.toISOString() ||
  daysBetween(businessDay(new Date(checkedAt)), businessDay(now)) >= checkDays;

export const dailyTask: DailyTask = async ({ db, clock }) => {
  const now = clock();
  const { checkDays } = await keepingState(db, now);
  const known = await readKnown(db);
  if (known !== undefined && !isDue(known.checked_at, now, checkDays)) return;
  const { check, broken, head } = await checkChain(db);
  for (const { seq, at } of broken)
    await openAnomaly(db, {
      ...{ type: "auditChainBroken", data: { seq, at }, key: String(seq) },
      ...{ subject: "Actividad", originId: null, userId: null, now },
    });
  const done = {
    checked_at: now.toISOString(),
    checked: check.checked,
    head_seq: head.seq,
    head_hash: head.hash,
  };
  await db
    .insertInto("audit_chain_check")
    .values({ id: knownId, ...done, cut_seq: null, cut_hash: null })
    .onConflict((conflict) => conflict.column("id").doUpdateSet(done))
    .execute();
};
