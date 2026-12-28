// X-Api-Version (ADR-0041 §3): the current and the previous contract are served; any other version gets 426 and
// the client reloads into the new one (RF-GE-04). A request without the header (a health check, an EventSource,
// which cannot send headers) is served.
import type { MiddlewareHandler } from "hono";
import { createMiddleware } from "hono/factory";
import { apiVersionHeader, guardCodes } from "../shared/protocol";
import { ApiError } from "./apiError";

export interface ApiVersionSetup {
  current: number;
  // A path served to every version.
  isExempt?: (path: string) => boolean;
}

export const createApiVersionCheck = ({
  current,
  isExempt = () => false,
}: ApiVersionSetup): MiddlewareHandler => {
  const accepted = new Set([String(current), String(current - 1)]);
  return createMiddleware(async (c, next) => {
    const version = c.req.header(apiVersionHeader);
    if (version !== undefined && !accepted.has(version) && !isExempt(c.req.path)) {
      throw new ApiError(426, guardCodes.versionOutdated, "The app has a new version: reload it.");
    }
    await next();
  });
};
