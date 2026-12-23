// How many screen-error reports each session sent in the current hour (ADR-0052 §5, RF-AN-07), in the process's
// memory and without timers: an older hour is dropped when a report of a newer one arrives.
export interface ReportLimiter {
  // Counts this report and answers how many the session sent in this hour, this one included.
  take(sessionKey: string, now: Date): number;
}

const hourOf = (now: Date): number => Math.floor(now.getTime() / 3_600_000);

export const createReportLimiter = (): ReportLimiter => {
  let hour = -1;
  let sent = new Map<string, number>();
  return {
    take(sessionKey, now) {
      if (hourOf(now) > hour) {
        hour = hourOf(now);
        sent = new Map();
      }
      const count = (sent.get(sessionKey) ?? 0) + 1;
      sent.set(sessionKey, count);
      return count;
    },
  };
};
