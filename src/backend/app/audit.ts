// Where Ferrebress plugs in the audit module (ADR-0050 §2), the one file that does: the catalogue of types and the
// tables its routes change by hand, both joined by glob; who acted (the session's account, read once the handler
// ends: RF-AU-04; the sign-in module leaves it there on the public routes that let someone in); from where (the
// device, the session's ref, which signs nobody in, the IP of ADR-0043 §3 and the route that answered, as declared:
// RF-AU-07; and the device's instant of the Acted-At header, RF-AU-06); why (auditReasons, RF-AU-08); and what is no action of a person (RF-AU-11, ADR-0050
// §4): 401, the confirm_needed before confirming and the refusals the screens never cause (they go to Anomalías). A
// repeated answer of the Idempotency-Key never reaches a route, so it writes nothing either. strict in tests and
// development: what the module cannot read throws there.
import type { Context } from "hono";
import { routePath } from "hono/route";
import { actedAtHeader } from "@modules/audit/shared/actedAtHeader";
import type { AuditSetup } from "@modules/audit/server/auditSetup";
import { createAudit } from "@modules/audit/server/createAudit";
import type { SignedInSession } from "@modules/signin/server/signinSetup";
import { auditTypeCatalog } from "@shared/audit/auditTypeCatalog";
import { securityLimits } from "@shared/security/securityLimits";
import type { AppEnv } from "./appEnv";
import { auditReasons } from "./auditReasons";
import { auditTables } from "./auditTables";
import { auditTrouble } from "./auditTrouble";
import { clientIp } from "./clientIp";
import { newId } from "./newId";
import { suspiciousCodes } from "./suspiciousCodes";

// RF-AU-06, ADR-0050 §4: the device's instant counts only within the window of securityLimits (RNF-15); any other
// is no instant at all.
const minuteMs = 60_000;
const daysBeforeMs = securityLimits.deviceTimeDaysBefore * 24 * 60 * minuteMs;
const minutesAfterMs = securityLimits.deviceTimeMinutesAfter * minuteMs;

const deviceAtOf = (c: Context<AppEnv>): string | null => {
  const at = Date.parse(c.req.header(actedAtHeader) ?? "");
  const now = c.var.clock().getTime();
  const isWithin = at >= now - daysBeforeMs && at <= now + minutesAfterMs;
  return isWithin ? new Date(at).toISOString() : null;
};

// drive_not_started: a return from Google nobody of this session asked for.
const skippedCodes = new Set(["confirm_needed", "drive_not_started", ...suspiciousCodes]);

// RF-US-29, RF-AU-10: reading a computer's code is only a step (login/qr/confirm or qr/approve decides), but for the
// phone of another account: a confirmation refused.
const isOnlyReading = (route: string, code: string | null): boolean =>
  route === "POST /api/login/qr/read" && code !== "code_of_other_account";

const routeOf = (c: Context<AppEnv>): string => `${c.req.method} ${routePath(c)}`;

export const auditSetup: AuditSetup<AppEnv> = {
  catalog: auditTypeCatalog,
  tables: auditTables,
  dbOf: (c) => c.var.db,
  // A public route has a session only once the sign-in module let someone in: otherwise nobody, nothing written.
  whoOf: (c) => (c.var.session as SignedInSession | undefined)?.userId ?? null,
  whereOf: (c) => ({
    device: c.var.session.device,
    sessionRef: c.var.session.ref,
    ip: clientIp(c),
    route: routeOf(c),
    deviceAt: deviceAtOf(c),
  }),
  reasonsOf: auditReasons,
  skip: (c, { status, code }) =>
    status === 401 || skippedCodes.has(code ?? "") || isOnlyReading(routeOf(c), code),
  isTooMany: (c) => auditTrouble.isTooMany(c, routeOf(c)),
  onUnwritten: (c, lost) => auditTrouble.unwritten(c, { ...lost, where: routeOf(c) }),
  onWritten: (c, bytes) => c.var.recordMetric("audit.bytes", bytes),
  now: (c) => c.var.clock().toISOString(),
  newId: (c) => newId(c.var.clock()),
  strict: !import.meta.env.PROD,
};

// audit(type, { edits }) goes right after allow on every route that is not GET; auditSummary is the one call business
// code makes; notePermission is the access module's onPermissionUsed; auditedDialect wraps the database where it opens.
export const { audit, auditSummary, notePermission, isAuditGuard, auditedDialect } = createAudit(auditSetup);
