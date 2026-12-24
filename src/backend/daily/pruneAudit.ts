// RF-AU-15, ADR-0050 §7, ADR-0037: once a day, after its first request was answered, the activity older than the
// years in force is deleted until none is left, 1000 entries per short transaction, yielding between them so other
// requests are not held. A lowering still waiting does not count yet, so nothing goes sooner than announced. The module keeps the cut in the chain's head, so the chain is still checked;
// like everything the system does, deleting leaves no entry (RF-AU-02).
import { pruneEntries } from "@modules/audit/server/pruneEntries";
import { keepingState } from "@backend/app/auditKeeping";
import type { DailyTask } from "./runDailyTasks";

const perBatch = 1000;

// Lets the requests waiting run before the next batch (no timer: only the turn of the event loop).
const yieldTurn = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

export const dailyTask: DailyTask = async ({ db, clock }) => {
  const now = clock();
  const { inForce } = await keepingState(db, now);
  const before = new Date(now);
  before.setUTCFullYear(before.getUTCFullYear() - inForce);
  while ((await pruneEntries(db, { before: before.toISOString(), max: perBatch })) === perBatch)
    await yieldTurn();
};
