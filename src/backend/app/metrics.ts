// The server's measures of the RNF-20 assumptions (ADR-0024 §2–4), with no timer: every API request but the
// health check is measured (time.server by route; with a session, devices.concurrent, the device's samples in
// X-Metrics and data.cellularPerMonth); the first one of a new hour writes the ended hour to metric_hour, after
// answering.
// Starting records a run and a crash before it; stopping writes the hour in course and records the stop.
import type { MiddlewareHandler } from "hono";
import { routePath } from "hono/route";
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { AppEnv } from "./appEnv";
import type { Clock } from "./clock";
import { hourlyMetrics, type HourlyMetrics } from "./hourlyMetrics";
import { readDeviceMetrics } from "./readDeviceMetrics";
import { serverRun } from "./serverRun";
import { writeMetricHours } from "./writeMetricHours";

export interface ServerMetrics {
  middleware: MiddlewareHandler<AppEnv>;
  // An orderly stop.
  stop: () => Promise<void>;
}

// A failed write loses its samples, never the request nor the process.
const logFailure = (error: unknown): void => console.error("Metrics not saved:", error);

// devices.concurrent: the sessions with activity in the same 5-minute window; one sample each time one joins.
const deviceCounter = (hours: HourlyMetrics): ((session: string, now: Date) => void) => {
  let window = { id: -1, sessions: new Set<string>() };
  return (session, now) => {
    const id = Math.floor(now.getTime() / 300_000);
    if (id !== window.id) window = { id, sessions: new Set() };
    if (window.sessions.has(session)) return;
    window.sessions.add(session);
    hours.record("devices.concurrent", window.sessions.size);
  };
};

// The device's samples and, on a phone network, the bytes of the request and its answer.
const recordDevice = async (
  hours: HourlyMetrics,
  c: Parameters<MiddlewareHandler<AppEnv>>[0],
): Promise<void> => {
  const { connection, samples } = readDeviceMetrics(c.req.header("X-Metrics"));
  for (const [name, value] of samples) hours.record(name, value);
  if (connection !== "cellular") return;
  const answer = await c.res.clone().arrayBuffer();
  hours.record("data.cellularPerMonth", Number(c.req.header("Content-Length") ?? 0) + answer.byteLength);
};

// The run's last request served, written once a minute at most.
const runToucher = ({
  db,
  id,
  start,
}: {
  db: Kysely<Database>;
  id: string;
  start: Date;
}): ((now: Date) => void) => {
  let touchedMinute = Math.floor(start.getTime() / 60_000);
  return (now) => {
    const minute = Math.floor(now.getTime() / 60_000);
    if (minute === touchedMinute) return;
    touchedMinute = minute;
    void serverRun.touch(db, id, now).catch(logFailure);
  };
};

export const startMetrics = async ({
  db,
  clock,
}: {
  db: Kysely<Database>;
  clock: Clock;
}): Promise<ServerMetrics> => {
  const { id, crashMs } = await serverRun.start(db, clock());
  const hours = hourlyMetrics(clock());
  if (crashMs !== null) {
    hours.record("downtime.restore", crashMs);
    await writeMetricHours(db, hours.take(clock()));
  }
  const countDevice = deviceCounter(hours);
  const touch = runToucher({ db, id, start: clock() });
  return {
    middleware: async (c, next) => {
      const started = performance.now();
      const now = c.var.clock();
      const ended = hours.roll(now);
      c.set("recordMetric", hours.record);
      await next();
      hours.record(`time.server ${c.req.method} ${routePath(c, -1)}`, performance.now() - started);
      // Absent on the sign-in routes and without a valid session: nobody signed out records a device's samples.
      const session: AppEnv["Variables"]["session"] | undefined = c.var.session;
      if (session) {
        await recordDevice(hours, c);
        countDevice(`${session.userId} ${session.device}`, now);
      }
      hours.answered();
      touch(now);
      if (ended.length > 0) void writeMetricHours(db, ended).catch(logFailure);
    },
    stop: async () => {
      await writeMetricHours(db, hours.take(clock()));
      await serverRun.stop(db, id, clock());
    },
  };
};
