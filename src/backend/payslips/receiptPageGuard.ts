// RF-RS-70 ADR-0063: what every answer of the page of the receipts goes through, since anybody may ask it: so much per network, whatever it ends in, counted before anything is
// looked for; and the headers that keep it out of copies, searches, frames and addresses. What Caddy also sends (deploy/site.caddy) is the whole site's; these are stricter.
import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { clientIp } from "@backend/app/clientIp";
import { ApiError } from "@modules/request-guard/server/apiError";
import { createAttempts } from "@modules/signin/server/attempts";
import { clientNetwork } from "@modules/signin/server/clientNetwork";
import { privatePageHeaders } from "@shared/payslips/privatePageHeaders";
import { securityLimits } from "@shared/security/securityLimits";

const asked = createAttempts<AppEnv>({
  clientIpOf: (c) => clientNetwork(clientIp(c)),
  elapsedMsOf: () => performance.now(),
  limits: {
    signInFailures: securityLimits.receiptPagePerNetwork,
    signInFailureMinutes: securityLimits.receiptPageMinutes,
  },
});

export const receiptPageGuard: MiddlewareHandler<AppEnv> = async (c, next) => {
  for (const [name, value] of Object.entries(privatePageHeaders)) c.header(name, value);
  if (asked.isBlocked(c)) throw new ApiError(429, "too_many_attempts", "Too many attempts: wait a while.");
  asked.fail(c);
  await next();
};
