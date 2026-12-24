// What the activity record cannot hold leaves its trace here (S4 SRV-2 and SRV-10, ADR-0050 §4): an entry that could not
// be written goes to the service's log and to Anomalías, with who and what, and the answer stays as it was; and past
// auditEmptyPerHour an account's actions that changed nothing are only counted there, so nobody floods the record nor
// acts without a trace. Neither ever throws, and both run outside the audited action in course.
import { AsyncLocalStorage } from "node:async_hooks";
import type { Context } from "hono";
import type { Kysely } from "kysely";
import * as v from "valibot";
import { createReportLimiter } from "@modules/anomalies/server/reportLimiter";
import { auditTroubleKinds as kinds } from "@shared/audit/auditTroubleKinds";
import { securityLimits } from "@shared/security/securityLimits";
import type { Database } from "@backend/db/schema";
import type { AppEnv } from "./appEnv";
import { businessDay } from "./businessDay";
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

const record = async (c: Context<AppEnv>, type: Kind, where: string): Promise<void> => {
  const { userId } = c.var.session;
  const now = c.var.clock();
  const key = `${userId}:${businessDay(now)}`;
  try {
    await outsideAction(() =>
      c.var.db.transaction().execute(async (trx) => {
        const data = { requests: withOne(await requestsBefore(trx, type, key), where) };
        await openAnomaly(trx, { type, key, data, subject: "Actividad", originId: null, userId, now });
      }),
    );
  } catch (error) {
    console.error("What the activity record could not hold was not told in Anomalías:", error);
  }
};

const isTooMany = async (c: Context<AppEnv>, where: string): Promise<boolean> => {
  if (limiter.take(c.var.session.userId, c.var.clock()) <= securityLimits.auditEmptyPerHour) return false;
  await record(c, "auditFlood", where);
  return true;
};

const unwritten = async (
  c: Context<AppEnv>,
  { error, type, where }: { error: unknown; type: string; where: string },
): Promise<void> => {
  const { userId } = c.var.session;
  console.error(`The activity entry ${type} of account ${userId} (${where}) could not be written:`, error);
  await record(c, "auditUnwritten", where);
};

export const auditTrouble = { isTooMany, unwritten };
