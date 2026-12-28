// How many times an hour, and a day where the hour is not enough, one account may do what needs no permission and leaves something saved (RNF-30, S11 SRV-1):
// past it, 429 without running. Right after the route's audit, which then writes the refusal, or counts it in
// Anomalías past auditEmptyPerHour; a route without one is counted there from here (auditTrouble).
import type { MiddlewareHandler } from "hono";
import { createMiddleware } from "hono/factory";
import { matchedRoutes, routePath } from "hono/route";
import { createReportLimiter, dayMs } from "@modules/anomalies/server/reportLimiter";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "./appEnv";
import { isAuditGuard } from "./audit";
import { auditTrouble } from "./auditTrouble";

const hourly = createReportLimiter();
const daily = createReportLimiter(dayMs);

export interface AccountCap {
  perHour: number;
  perDay?: number;
}

export const accountCap = ({ perHour, perDay = Infinity }: AccountCap): MiddlewareHandler<AppEnv> =>
  createMiddleware<AppEnv>(async (c, next) => {
    const route = `${c.req.method} ${routePath(c)}`;
    const key = `${route}|${c.var.session.userId}`;
    const now = c.var.clock();
    // What the hour refuses does not use up the day.
    if (hourly.take(key, now) <= perHour && daily.take(key, now) <= perDay) return next();
    if (!matchedRoutes(c).some(({ handler }) => isAuditGuard(handler)))
      await auditTrouble.isTooMany(c, route);
    throw new ApiError(429, "too_many_attempts", "Too many: wait a while.");
  });
