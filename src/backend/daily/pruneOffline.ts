// ADR-0060 §5, ADR-0037: once a day, after its first request was answered, the keys of sign-ins older than offlineKeptDays, with
// what arrived with them, and the reviews decided before then are deleted until none is left, yielding between them.
// S4 SRV-15, RNF-33: only by a clock that is sure (sureNow), never by one gone ahead.
import { ownTables } from "@modules/offline-queue/server/ownTables";
import { pruneOffline } from "@modules/offline-queue/server/pruneOffline";
import { yieldTurn } from "@backend/app/auditChainTurn";
import { sureNow } from "@backend/app/sureNow";
import { securityLimits } from "@shared/security/securityLimits";
import type { DailyTask } from "./runDailyTasks";

const dayMs = 24 * 60 * 60 * 1000;
const perBatch = 500;

export const dailyTask: DailyTask = async ({ db, clock }) => {
  const now = await sureNow(db, clock(), securityLimits.offlineKeptDays);
  if (!now) return;
  const before = new Date(now.getTime() - securityLimits.offlineKeptDays * dayMs).toISOString();
  for (let gone = 1; gone > 0; await yieldTurn())
    gone = await pruneOffline(ownTables(db), { before, max: perBatch });
};
