// RF-AU-15, ADR-0050 §7, ADR-0037: once a day with its first request, the activity older than the years in force is
// deleted, at most 1000 entries a day so that request is not delayed. A lowering still waiting does not count yet, so
// nothing goes sooner than announced. The module keeps the cut in the chain's head, so the chain is still checked;
// like everything the system does, deleting leaves no entry (RF-AU-02).
import { pruneEntries } from "@modules/audit/server/pruneEntries";
import { keepingState } from "@backend/app/auditKeeping";
import type { DailyTask } from "./runDailyTasks";

const perDay = 1000;

export const dailyTask: DailyTask = async ({ db, clock }) => {
  const now = clock();
  const { inForce } = await keepingState(db, now);
  const before = new Date(now);
  before.setUTCFullYear(before.getUTCFullYear() - inForce);
  await pruneEntries(db, { before: before.toISOString(), max: perDay });
};
