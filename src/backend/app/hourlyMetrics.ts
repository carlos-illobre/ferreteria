// The in-memory accumulator of the server's indicators for the hour in course (ADR-0024 §2), with no timer: the
// first request of a new hour ends the previous one. When it ends, the process's own measures are added:
// server.rssBusy (its largest memory) and server.cpuPerRequest in an hour with requests; server.rssIdle and
// server.cpuIdle (per hour) when whole hours went by without any (RNF-20).
import { metricStats, type MetricStats } from "./metricStats";
import type { MetricHour } from "./writeMetricHours";

const hourMs = 3_600_000;
const hourIndex = (instant: Date): number => Math.floor(instant.getTime() / hourMs);
// User and system CPU of the process, in microseconds.
const cpuMicros = (): number => {
  const { user, system } = process.cpuUsage();
  return user + system;
};

// Whole hours without requests between the last one (or the start) and now, written at the hour before now.
const idle = ({ now, index, lastCpu }: { now: Date; index: number; lastCpu: number }): MetricHour[] => {
  const idleHours = hourIndex(now) - index - 1;
  if (idleHours < 1) return [];
  const at = new Date((hourIndex(now) - 1) * hourMs);
  return [
    { name: "server.rssIdle", at, stats: metricStats.ofSample(process.memoryUsage.rss()) },
    { name: "server.cpuIdle", at, stats: metricStats.ofSample((cpuMicros() - lastCpu) / idleHours) },
  ];
};

export interface HourlyMetrics {
  record: (name: string, value: number) => void;
  // A request was answered.
  answered: () => void;
  // At the start of a request: the ended hours to write, if this one starts a new hour.
  roll: (now: Date) => MetricHour[];
  // The hour in course so far, to write it now (a stop, a crash); it starts again empty.
  take: (now: Date) => MetricHour[];
}

export const hourlyMetrics = (start: Date): HourlyMetrics => {
  let index = hourIndex(start);
  let stats = new Map<string, MetricStats>();
  let requests = 0;
  let cpuAtHourStart = cpuMicros();
  // After the last request answered, or at the start.
  let lastCpu = cpuAtHourStart;
  const record = (name: string, value: number): void => {
    const sample = metricStats.ofSample(value);
    const saved = stats.get(name);
    stats.set(name, saved ? metricStats.merge(saved, sample) : sample);
  };
  const take = (now: Date): MetricHour[] => {
    if (requests > 0) record("server.cpuPerRequest", (lastCpu - cpuAtHourStart) / requests);
    const at = new Date(index * hourMs);
    const rows = [...stats].map(([name, hourStats]) => ({ name, at, stats: hourStats }));
    index = hourIndex(now);
    stats = new Map();
    requests = 0;
    cpuAtHourStart = cpuMicros();
    return rows;
  };
  return {
    record,
    answered: () => {
      requests += 1;
      lastCpu = cpuMicros();
      record("activity.byHour", 1);
      record("server.rssBusy", process.memoryUsage.rss());
    },
    roll: (now) => (hourIndex(now) === index ? [] : [...idle({ now, index, lastCpu }), ...take(now)]),
    take,
  };
};
