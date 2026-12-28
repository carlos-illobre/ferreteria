// S11 NEW-4 NEW-7: one tab of this browser at a time (Web Locks). Chrome, the only browser of the shop (RNF-04), has them on
// every https site; without them (S11 NEW-9: only a page served without https) no tab waits for another.
const BASE = import.meta.env.BASE_URL;
const PENDING = `${BASE}|pending`;

// What a wait on the network or on another tab lasts at most while the person leaves.
const WAIT_MS = 5000;

const nothing = (): void => undefined;

export const inTurn = async <T>(name: string, run: () => Promise<T>): Promise<T> =>
  navigator.locks ? await navigator.locks.request(`${BASE}|${name}`, run) : run();

// It never fails: whoever waits goes on all the same.
export const within = (done: Promise<unknown>): Promise<void> =>
  Promise.race([done.then(nothing, nothing), new Promise<void>((resolve) => setTimeout(resolve, WAIT_MS))]);

// Something of this tab is not on the server yet: the others wait for it before closing the session.
export const holdWhile = (settled: Promise<unknown>): void =>
  void navigator.locks?.request(PENDING, { mode: "shared" }, () => settled);

// Until no tab has anything on its way.
export const allSent = async (): Promise<void> => {
  await navigator.locks?.request(PENDING, { signal: AbortSignal.timeout(WAIT_MS) }, nothing).catch(nothing);
};
