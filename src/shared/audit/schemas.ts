// The contract of Actividad (CU-21, RF-AU-19, ADR-0050 §9, ADR-0028 §3): what the list may ask in its query, the
// audit module's filter (dates as instants, done by, done to, type, group, outcome and the page) and, on the screen's
// first page, that it also wants what the filters offer.
import * as v from "valibot";
import { auditFilterSchema } from "@modules/audit/shared/auditSchemas";

// An instant as toISOString writes it («2026-12-16T03:00:00.000Z», 24 letters), bounded before it is parsed (RNF-30).
const isInstant = (value: string): boolean =>
  !Number.isNaN(Date.parse(value)) && new Date(value).toISOString() === value;
const instant = v.optional(v.pipe(v.string(), v.maxLength(24), v.check(isInstant)));

export const activityQuerySchema = v.object({
  ...auditFilterSchema.entries,
  from: instant,
  to: instant,
  choices: v.optional(v.literal("1")),
});

export type ActivityQuery = v.InferInput<typeof activityQuerySchema>;
