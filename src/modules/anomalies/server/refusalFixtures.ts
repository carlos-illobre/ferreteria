// The module's tests of the suspicious requests (RF-AU-11): a refusal recorded and what is stored.
import type { Kysely } from "kysely";
import type { AnomalyRow } from "../shared/types";
import { at, errorSetup, errorWatcher } from "./anomaliesFixtures";
import { listAnomalies } from "./listAnomalies";
import { recordRefusal } from "./recordRefusal";
import { createReportLimiter } from "./reportLimiter";
import type { AnomalyTables } from "./tables";

// One limiter per database, as the host has one per process.
const limiters = new WeakMap<object, ReturnType<typeof createReportLimiter>>();
export const refuse = (
  db: Kysely<AnomalyTables>,
  [userId, where, code]: string[],
  now = at("10:00"),
): Promise<void> => {
  const limiter = limiters.get(db) ?? createReportLimiter();
  limiters.set(db, limiter);
  const refusal = { userId: String(userId), where: String(where), code: String(code) };
  return recordRefusal(db, errorSetup(), { ...refusal, limiter, now });
};

export const shown = async (
  db: Kysely<AnomalyTables>,
): Promise<Pick<AnomalyRow, "kind" | "userId" | "day" | "occurrences" | "data">[]> =>
  (await listAnomalies(db, errorSetup(), errorWatcher())).map(({ kind, userId, day, occurrences, data }) => ({
    kind,
    userId,
    day,
    occurrences,
    data,
  }));
