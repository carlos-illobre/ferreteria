// Where Ferrebress plugs in the audit module (ADR-0050 §2), the one file that does: the catalogue of types and the
// tables its routes change by hand, both joined by glob; who acted (the session's account, read once the handler
// ends: RF-AU-04; the sign-in module leaves it there on the public routes that let someone in); from where (the
// device, the session's ref, which signs nobody in, the IP of ADR-0043 §3 and the route that answered, as declared:
// RF-AU-07); why (auditReasons, RF-AU-08); and what is no action of a person (RF-AU-11, ADR-0050
// §4): 401, the confirm_needed before confirming and the refusals the screens never cause (they go to Anomalías). A
// repeated answer of the Idempotency-Key never reaches a route, so it writes nothing either. strict in tests and
// development: what the module cannot read throws there.
import { routePath } from "hono/route";
import type { AuditSetup } from "@modules/audit/server/auditSetup";
import { createAudit } from "@modules/audit/server/createAudit";
import type { SignedInSession } from "@modules/signin/server/signinSetup";
import { auditTypeCatalog } from "@shared/audit/auditTypeCatalog";
import type { AppEnv } from "./appEnv";
import { auditReasons } from "./auditReasons";
import { auditTables } from "./auditTables";
import { clientIp } from "./clientIp";
import { newId } from "./newId";
import { suspiciousCodes } from "./suspiciousCodes";

const skippedCodes = new Set(["confirm_needed", ...suspiciousCodes]);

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
    route: `${c.req.method} ${routePath(c)}`,
    deviceAt: null,
  }),
  reasonsOf: auditReasons,
  skip: (_, { status, code }) => status === 401 || skippedCodes.has(code ?? ""),
  now: (c) => c.var.clock().toISOString(),
  newId: (c) => newId(c.var.clock()),
  strict: !import.meta.env.PROD,
};

// audit(type, { edits }) goes right after allow on every route that is not GET; auditSummary is the one call business
// code makes; notePermission is the access module's onPermissionUsed; auditedDialect wraps the database where it opens.
export const { audit, auditSummary, notePermission, isAuditGuard, auditedDialect } = createAudit(auditSetup);
