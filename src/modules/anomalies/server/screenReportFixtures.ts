// The module's tests of the screens' reports (RF-AN-05, RF-AN-07): a report, a new database with new limiters for each
// test, a report received and what is stored.
import type { Kysely } from "kysely";
import type { ScreenErrorReport } from "../shared/screenErrorSchema";
import type { AnomalyRow } from "../shared/types";
import { anomalyTestDb, at, errorSetup, errorWatcher } from "./anomaliesFixtures";
import type { AnomalySetup } from "./anomalySetup";
import { listAnomalies } from "./listAnomalies";
import { receiveScreenError } from "./receiveScreenError";
import { createReportLimiter, dayMs } from "./reportLimiter";
import type { AnomalyTables } from "./tables";

export const report = (overrides: Partial<ScreenErrorReport> = {}): ScreenErrorReport => ({
  name: "TypeError",
  message: "x is undefined",
  screen: "/product/:id",
  frames: [{ file: "/assets/index-a1.js", fn: "render", line: 1, column: 200 }],
  version: "1.4.0",
  cause: "error",
  ...overrides,
});

export interface ReportsHost {
  db: Kysely<AnomalyTables>;
  rows: () => Promise<AnomalyRow[]>;
  receive: (
    sent: unknown,
    userId?: string,
    given?: { time?: string; setup?: AnomalySetup },
  ) => Promise<{ kept: boolean }>;
  shown: () => Promise<Pick<AnomalyRow, "kind" | "subject" | "userId" | "occurrences">[]>;
}

export const reportsHost = async (given?: Kysely<AnomalyTables>): Promise<ReportsHost> => {
  const db = given ?? (await anomalyTestDb());
  const limiters = { limiter: createReportLimiter(), dayLimiter: createReportLimiter(dayMs) };
  const rows = () => listAnomalies(db, errorSetup(), errorWatcher());
  return {
    db,
    rows,
    receive: (sent, userId = "u1", { time = "10:00", setup = errorSetup() } = {}) =>
      receiveScreenError(db, setup, { report: sent, userId, ...limiters, now: at(time) }),
    shown: async () =>
      (await rows()).map(({ kind, subject, userId, occurrences }) => ({
        kind,
        subject,
        userId,
        occurrences,
      })),
  };
};
