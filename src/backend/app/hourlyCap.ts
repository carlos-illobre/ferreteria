// How many times an hour one account may do what needs no permission and leaves something saved (RNF-30, S11 SRV-1):
// past it, 429 without running. Right after the route's audit, which then writes the refusal, or counts it in
// Anomalías past auditEmptyPerHour; a route without one is counted there from here (auditTrouble).
import type { MiddlewareHandler } from "hono";
import { createMiddleware } from "hono/factory";
import { matchedRoutes, routePath } from "hono/route";
import { createReportLimiter } from "@modules/anomalies/server/reportLimiter";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "./appEnv";
import { isAuditGuard } from "./audit";
import { auditTrouble } from "./auditTrouble";

const limiter = createReportLimiter();

export const hourlyCap = (perAccountHour: number): MiddlewareHandler<AppEnv> =>
  createMiddleware<AppEnv>(async (c, next) => {
    const route = `${c.req.method} ${routePath(c)}`;
    if (limiter.take(`${route}|${c.var.session.userId}`, c.var.clock()) <= perAccountHour) return next();
    if (!matchedRoutes(c).some(({ handler }) => isAuditGuard(handler)))
      await auditTrouble.isTooMany(c, route);
    throw new ApiError(429, "too_many_attempts", "Too many in an hour: wait a while.");
  });
