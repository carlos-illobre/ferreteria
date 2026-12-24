// Where Ferrebress plugs in the anomalies module (ADR-0052 §8): its kinds, the refusals its screens never cause, the
// security numbers of the screen-error reports, its ids and its business day; and who looks on each request
// (viewerOf), with the permissions the route's guard left and the access module's own refusal. They see what they hold
// (can), also a kind whose permission waits for a confirmation: reviewing it asks to confirm (require, RF-US-29)
// instead of answering that it does not exist.
import type { Context } from "hono";
import { requirePermission } from "@modules/access/server/requirePermission";
import type { AnomalySetup } from "@modules/anomalies/server/anomalySetup";
import type { AnomalyViewer } from "@modules/anomalies/shared/types";
import { anomalyCatalog } from "@shared/anomalies/anomalyCatalog";
import { securityLimits } from "@shared/security/securityLimits";
import { accessSetup } from "./access";
import type { AppEnv } from "./appEnv";
import { businessDay } from "./businessDay";
import { newId } from "./newId";
import { suspiciousCodes } from "./suspiciousCodes";

export const anomalySetup: AnomalySetup = {
  kinds: anomalyCatalog,
  suspiciousCodes,
  limits: {
    reportsPerAccountHour: securityLimits.screenErrorsPerAccountHour,
    newScreenErrorsPerDay: securityLimits.newScreenErrorsPerDay,
    newScreenErrorsPerAccountDay: securityLimits.newScreenErrorsPerAccountDay,
    reportBytes: securityLimits.screenErrorBytes,
    recordsPerCaseHour: securityLimits.anomalyRecordsPerHour,
    recordsPerAccountHour: securityLimits.accountRecordsPerHour,
  },
  newId,
  dayOf: businessDay,
};

export const viewerOf = (c: Context<AppEnv>): AnomalyViewer => {
  const actor = { userId: c.var.session.userId, permissions: c.var.permissions };
  return {
    userId: actor.userId,
    can: (permission) => c.var.heldPermissions.has(permission),
    require: (permission) => requirePermission(accessSetup, actor, permission),
  };
};
