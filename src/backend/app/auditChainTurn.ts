// S4 SRV-9 (ADR-0050 §6 and §7): the long walks over the activity's chain — checking it (the daily task and «Revisar
// el registro») and deleting what expired — run one at a time, never at once: a deletion in the middle of a check
// would look like a broken link. Each yields its turn between pages, so other requests are not held meanwhile.
let queue: Promise<unknown> = Promise.resolve();

export const oneAtATime = <T>(work: () => Promise<T>): Promise<T> => {
  const run = queue.then(work, work);
  queue = run.catch(() => undefined);
  return run;
};

// Lets the requests waiting run before the next page (no timer: only the turn of the event loop).
export const yieldTurn = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));
