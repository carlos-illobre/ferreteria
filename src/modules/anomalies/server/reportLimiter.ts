// How many times each key arrived in the current hour, in the process's memory and without timers: an older hour is
// dropped when something of a newer one arrives. The keys: a session, for its screen-error reports (ADR-0052 §5,
// RF-AN-07); a server error or an account, for what is written of each (§4, §6).
export interface ReportLimiter {
  // Counts this one and answers how many of the key arrived in this hour, this one included.
  take(key: string, now: Date): number;
}

const hourOf = (now: Date): number => Math.floor(now.getTime() / 3_600_000);

export const createReportLimiter = (): ReportLimiter => {
  let hour = -1;
  let sent = new Map<string, number>();
  return {
    take(key, now) {
      if (hourOf(now) > hour) {
        hour = hourOf(now);
        sent = new Map();
      }
      const count = (sent.get(key) ?? 0) + 1;
      sent.set(key, count);
      return count;
    },
  };
};
