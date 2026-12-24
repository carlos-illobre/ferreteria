// The contract of Actividad (CU-21, RF-AU-19, RF-AU-16, ADR-0050 §7 and §9, ADR-0028 §3): what the list may ask in its
// query, the audit module's filter (dates as instants, done by, done to, type, group, outcome and the page) and, on the
// screen's first page, that it also wants what the filters offer; and how long it is kept, as Administración saves it.
import * as v from "valibot";
import { auditFilterSchema } from "@modules/audit/shared/auditSchemas";

export const activityQuerySchema = v.object({
  ...auditFilterSchema.entries,
  choices: v.optional(v.literal("1")),
});

export type ActivityQuery = v.InferInput<typeof activityQuerySchema>;

// RF-AU-15, RF-AU-16: the numbers changed in Administración, whole; their range is checked on the server.
const whole = v.optional(v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1000)));

export const auditKeepingChangeSchema = v.object({ years: whole, checkDays: whole });
