// The contract of Actividad (CU-21, RF-AU-19, ADR-0050 §9, ADR-0028 §3): what the list may ask in its query, the
// audit module's filter (dates as instants, done by, done to, type, group, outcome and the page) and, on the screen's
// first page, that it also wants what the filters offer.
import * as v from "valibot";
import { auditFilterSchema } from "@modules/audit/shared/auditSchemas";

export const activityQuerySchema = v.object({
  ...auditFilterSchema.entries,
  choices: v.optional(v.literal("1")),
});

export type ActivityQuery = v.InferInput<typeof activityQuerySchema>;
