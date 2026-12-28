// When the timer last took care of a copy and of a test: what backup_run says, or what this server did itself, the later
// (also when nothing was written: another instance held the slot). One of its own after now is of a clock that was
// ahead and is back: it counts no more (RNF-33).
import { latestDate } from "./latestDate";
import type { LastTasks } from "./nextTask";

const later = (one: Date | null, other: Date | null): Date | null =>
  one && other && other > one ? other : (one ?? other);

export const lastDone = (saved: LastTasks, own: LastTasks, now: Date): LastTasks => {
  const real = (at: Date | null): Date | null => (at && at.toISOString() <= latestDate(now) ? at : null);
  return { copy: later(saved.copy, real(own.copy)), test: later(saved.test, real(own.test)) };
};
