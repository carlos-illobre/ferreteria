// X-Api-Version (ADR-0041 §3): the current and the previous contract are served; any other version gets 426
// and the client reloads into the new one (RF-GE-04). A request without the header (health check, the
// event stream, which cannot send headers) is served.
import { createMiddleware } from "hono/factory";
import { apiVersion } from "@shared/api-version";
import { ApiError } from "@modules/request-guard/server/apiError";

const accepted = new Set([String(apiVersion), String(apiVersion - 1)]);

export const apiVersionCheck = createMiddleware(async (c, next) => {
  const version = c.req.header("X-Api-Version");
  if (version !== undefined && !accepted.has(version)) {
    throw new ApiError(426, "version_outdated", "The app has a new version: reload it.");
  }
  await next();
});
