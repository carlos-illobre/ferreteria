// ADR-0030 §1: the event channel that an answer of the server closed for good (a 502 while it restarts) opens again by
// itself. Each wait is twice the one before, up to a minute, half of it at random so the devices do not come back all
// at once. Before opening it, a small request says whether the server is there: an EventSource does not tell why it was
// refused, and one refused because the session ended (401) is not tried again.
const firstMs = 2_000;
const longestMs = 60_000;
const sessionPath = "/api/login/account";

export const waitMs = (tries: number, random: number): number =>
  Math.min(longestMs, firstMs * 2 ** tries) * (0.5 + random / 2);

export interface Reopening {
  // The channel was closed for good.
  later: () => void;
  // Nobody wants it now: the screen is hidden or nobody listens.
  stop: () => void;
  // It opened: the next waits are short again.
  opened: () => void;
}

const isDown = (status: number): boolean => status === 0 || status === 429 || status >= 500;

export const createReopening = (open: () => void): Reopening => {
  let tries = 0;
  let isEnded = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let asking = new AbortController();
  const ask = async (): Promise<void> => {
    const { signal } = asking;
    const status = await fetch(sessionPath, { cache: "no-store", signal }).then(
      (answer) => answer.status,
      () => 0,
    );
    if (signal.aborted) return;
    if (isDown(status)) return later();
    isEnded = status === 401;
    open();
  };
  const later = (): void => {
    if (isEnded) return;
    timer = setTimeout(() => void ask(), waitMs(tries, Math.random()));
    tries += 1;
  };
  const reset = (): void => {
    tries = 0;
    isEnded = false;
  };
  return {
    later,
    stop: () => {
      clearTimeout(timer);
      asking.abort();
      asking = new AbortController();
      reset();
    },
    opened: reset,
  };
};
