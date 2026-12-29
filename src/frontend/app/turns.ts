// S11 NEW-4 NEW-7: what the tabs of this browser tell each other with Web Locks: one closes the session at a time, and which
// ones have something the server does not. Chrome, the only browser of the shop (RNF-04), has them on every https site;
// without them (S11 NEW-9: only a page served without https) no tab waits for another.
const BASE = import.meta.env.BASE_URL;
const PENDING = `${BASE}|pending|`;

// This tab, for the others.
export const thisTab = crypto.randomUUID();

// What a wait on the network lasts at most while the person leaves.
const WAIT_MS = 5000;

const nothing = (): void => undefined;

export const inTurn = async <T>(name: string, run: () => Promise<T>): Promise<T> =>
  navigator.locks ? await navigator.locks.request(`${BASE}|${name}`, run) : run();

// It never fails: whoever waits goes on all the same.
export const within = (done: Promise<unknown>, ms = WAIT_MS): Promise<void> =>
  Promise.race([done.then(nothing, nothing), new Promise<void>((resolve) => setTimeout(resolve, ms))]);

// Something of this tab is not on the server yet: the others know until it is.
export const holdWhile = (settled: Promise<unknown>): void =>
  void navigator.locks?.request(PENDING + thisTab, { mode: "shared" }, () => settled);

// The other tabs that have something not saved.
export const tabsPending = async (): Promise<string[]> => {
  const { held = [] } = (await navigator.locks?.query()) ?? {};
  const tabs = held.flatMap(({ name }) => (name?.startsWith(PENDING) ? [name.slice(PENDING.length)] : []));
  return [...new Set(tabs)].filter((tab) => tab !== thisTab);
};
