// RF-AN-05, RF-AN-06 (ADR-0052 §4): an unexpected failure goes to Anomalías («Error inesperado en el servidor»), next
// to the service's log: a request answered 500 (requestGuard), a start or daily task, the copies' timer, reading a photo
// and the event channel. It never throws nor logs. When what failed is that the database is locked or its disk is full,
// writing it now would hold the whole server again until it gives up (S5 SRV-9): it waits in memory, the last of each
// where, and is written once an action could write (tellWaiting, server.ts). It runs outside the audited action in
// course, if any: the anomaly is not something the person changed.
import { AsyncLocalStorage } from "node:async_hooks";
import { recordServerError } from "@modules/anomalies/server/recordServerError";
import { isDatabaseStuck } from "@backend/db/dialect";
import { createReportLimiter } from "@modules/anomalies/server/reportLimiter";
import { anomalySetup } from "./anomalies";
import type { StartContext } from "./featureModules";
import { readConfig } from "./readConfig";

export type FailureContext = Pick<StartContext, "db" | "clock">;

export interface Failure {
  // The declared route, or the work: «tarea del día: lateOrders» (its words: backend/anomalies/requestWords).
  where: string;
  error: unknown;
  // What the person was answered; none when nobody waited for it.
  status?: number;
}

const outsideAction = AsyncLocalStorage.snapshot();
const limiter = createReportLimiter();
// By database, so nothing of one is ever written in another; by where, so a flood keeps one of each.
const waiting = new WeakMap<object, Map<string, { failure: Failure; now: Date }>>();

const write = (db: FailureContext["db"], { where, error, status = 0 }: Failure, now: Date): Promise<void> =>
  outsideAction(() => {
    const { version } = readConfig(process.env);
    return recordServerError(db, anomalySetup, { where, error, status, version, limiter, now });
  });

export const recordFailure = async ({ db, clock }: FailureContext, failure: Failure): Promise<void> => {
  const now = clock();
  if (!isDatabaseStuck(failure.error)) return write(db, failure, now);
  const kept = waiting.get(db) ?? new Map();
  waiting.set(db, kept.set(failure.where, { failure, now }));
};

// What waited for the database, each with the time it failed.
export const tellWaiting = async (db: FailureContext["db"]): Promise<void> => {
  const kept = waiting.get(db);
  if (!kept) return;
  waiting.delete(db);
  for (const { failure, now } of kept.values()) await write(db, failure, now);
};
