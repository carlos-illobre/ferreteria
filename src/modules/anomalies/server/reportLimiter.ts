// How many times each key arrived in the current window (an hour unless said), in the process's memory and without
// timers: a window is dropped when something of another one arrives (also an
// earlier one: a server clock that jumped ahead and came back never leaves a count stuck, S11 SRV-5). The keys: an account, for its
// screen-error reports in an hour and its new errors in a day (ADR-0052 §5, RF-AN-07); a server error or a refused
// request of an account, for what is written of each (§4, §6).
export interface ReportLimiter {
  // Counts this one and answers how many of the key arrived in this window, this one included.
  take(key: string, now: Date): number;
}

export const hourMs = 3_600_000;
export const dayMs = 24 * hourMs;

export const createReportLimiter = (windowMs = hourMs): ReportLimiter => {
  let current = -1;
  let arrived = new Map<string, number>();
  return {
    take(key, now) {
      const window = Math.floor(now.getTime() / windowMs);
      if (window !== current) {
        current = window;
        arrived = new Map();
      }
      const count = (arrived.get(key) ?? 0) + 1;
      arrived.set(key, count);
      return count;
    },
  };
};
