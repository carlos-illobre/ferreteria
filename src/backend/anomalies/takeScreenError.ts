// POST /api/anomalies/screenError (RF-AN-05, RF-AN-07, ADR-0052 §5): the uncaught error of a signed-in person's screen.
// The route is open to any account, so the server trusts nothing of it: its own cap of the body, reports an hour and
// new errors a day per account, new errors a day of everyone and the report's schema, with the message hidden again. It always answers 200 { kept }:
// the page never retries. One too big counts as a report too. Nothing of who sent it is stored.
import type { Context } from "hono";
import { anomalySetup } from "@backend/app/anomalies";
import type { AppEnv } from "@backend/app/appEnv";
import { createReportLimiter, dayMs } from "@modules/anomalies/server/reportLimiter";
import { receiveScreenError } from "@modules/anomalies/server/receiveScreenError";

const limiter = createReportLimiter();
const dayLimiter = createReportLimiter(dayMs);

const receive = async (c: Context<AppEnv>, report: unknown): Promise<Response> => {
  const { userId } = c.var.session;
  const arrival = { report, userId, limiter, dayLimiter, now: c.var.clock() };
  return c.json(await receiveScreenError(c.var.db, anomalySetup, arrival));
};

// The body is already in memory, whole and under the general cap (request-guard's bodyLimit); its own is checked before
// reading it as JSON.
export const takeScreenError = async (c: Context<AppEnv>): Promise<Response> => {
  const { byteLength } = await c.req.arrayBuffer();
  const isTooBig = byteLength > anomalySetup.limits.reportBytes;
  return receive(c, isTooBig ? undefined : await c.req.json().catch(() => undefined));
};
