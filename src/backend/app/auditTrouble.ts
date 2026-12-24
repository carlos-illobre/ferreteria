// What the activity record cannot hold leaves its trace here (S4 SRV-2 and SRV-10, ADR-0050 §4): an entry that could not
// be written goes to the service's log and to Anomalías, with who and what, and the answer stays as it was; and past
// auditEmptyPerHour an account's actions that changed nothing are only counted there, so nobody floods the record nor
// acts without a trace: written as any flood (floodLimit: the first of each route always). With the database locked, an
// entry not written waits for it (onceDatabaseIsBack). Neither ever throws, and both run outside the audited action in course.
import { AsyncLocalStorage } from "node:async_hooks";
import type { Context } from "hono";
import type { Kysely } from "kysely";
import * as v from "valibot";
import { floodLimit } from "@modules/anomalies/server/floodLimit";
import { createReportLimiter } from "@modules/anomalies/server/reportLimiter";
import { auditTroubleKinds as kinds } from "@shared/audit/auditTroubleKinds";
import { securityLimits } from "@shared/security/securityLimits";
import { isDatabaseStuck } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import { anomalySetup } from "./anomalies";
import type { AppEnv } from "./appEnv";
import { businessDay } from "./businessDay";
import { onceDatabaseIsBack } from "./onceDatabaseIsBack";
import { openAnomaly } from "./openAnomaly";

type Kind = keyof typeof kinds;
type Requests = v.InferOutput<(typeof kinds)[Kind]["data"]>["requests"];

const outsideAction = AsyncLocalStorage.snapshot();
const limiter = createReportLimiter();

const requestsBefore = async (db: Kysely<Database>, type: Kind, key: string): Promise<Requests> => {
  const open = await db
    .selectFrom("anomaly")
    .select("data")
    .where("open_key", "=", `${type}:${key}`)
    .executeTakeFirst();
  return open ? v.parse(kinds[type].data, JSON.parse(String(open.data))).requests : [];
};

const withOne = (requests: Requests, where: string): Requests =>
  requests.some((request) => request.where === where)
    ? requests.map((one) => (one.where === where ? { where, times: one.times + 1 } : one))
    : [...requests, { where, times: 1 }];

interface Trouble {
  db: Kysely<Database>;
  userId: string;
  now: Date;
  where: string;
}

const troubleOf = (c: Context<AppEnv>, where: string): Trouble => ({
  ...{ db: c.var.db, userId: c.var.session.userId, now: c.var.clock(), where },
});

const record = async (type: Kind, { db, userId, now, where }: Trouble): Promise<void> => {
  const key = `${userId}:${businessDay(now)}`;
  try {
    await outsideAction(() =>
      db.transaction().execute(async (trx) => {
        const data = { requests: withOne(await requestsBefore(trx, type, key), where) };
        await openAnomaly(trx, { type, key, data, subject: "Actividad", originId: null, userId, now });
      }),
    );
  } catch (error) {
    console.error("What the activity record could not hold was not told in Anomalías:", error);
  }
};

const isTooMany = async (c: Context<AppEnv>, where: string): Promise<boolean> => {
  const trouble = troubleOf(c, where);
  const { userId, now } = trouble;
  if (limiter.take(`empty|${userId}`, now) <= securityLimits.auditEmptyPerHour) return false;
  if (floodLimit({ userId, of: where, limiter, now }, anomalySetup.limits).isWritten)
    await record("auditFlood", trouble);
  return true;
};

const unwritten = async (
  c: Context<AppEnv>,
  { error, type, where }: { error: unknown; type: string; where: string },
): Promise<void> => {
  const trouble = troubleOf(c, where);
  console.error(
    `The activity entry ${type} of account ${trouble.userId} (${where}) could not be written:`,
    error,
  );
  const tell = (): Promise<void> => record("auditUnwritten", trouble);
  if (!isDatabaseStuck(error)) return tell();
  // Each one counts: none takes another's place.
  onceDatabaseIsBack.keep(trouble.db, `auditUnwritten|${crypto.randomUUID()}`, tell);
};

export const auditTrouble = { isTooMany, unwritten };
