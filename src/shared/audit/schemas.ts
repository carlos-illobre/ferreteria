// The contract of Actividad (CU-21, RF-AU-19, RF-AU-16, ADR-0050 §7 and §9, ADR-0028 §3): what the list may ask in its
// query, the audit module's filter (dates as instants, done by, done to, type, group, outcome and the page) and, on the
// screen's first page, that it also wants what the filters offer; and how long it is kept, as Administración saves it.
import * as v from "valibot";
import { activitySpans, type ActivitySpan } from "./activitySpans";
import { auditFilterSchema } from "@modules/audit/shared/auditSchemas";

// An instant as toISOString writes it («2026-12-16T03:00:00.000Z», 24 letters), bounded before it is parsed (RNF-30).
const isInstant = (value: string): boolean =>
  !Number.isNaN(Date.parse(value)) && new Date(value).toISOString() === value;
const instant = v.optional(v.pipe(v.string(), v.maxLength(24), v.check(isInstant)));

export const activityQuerySchema = v.object({
  ...auditFilterSchema.entries,
  from: instant,
  to: instant,
  // S4 UI-13: a quick span by name, counted by the server from its own today.
  span: v.optional(v.picklist(Object.keys(activitySpans) as ActivitySpan[])),
  choices: v.optional(v.literal("1")),
});

export type ActivityQuery = v.InferInput<typeof activityQuerySchema>;

// RF-AU-15, RF-AU-16: the numbers changed in Administración, whole; their range is checked on the server.
const whole = v.optional(v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1000)));

export const auditKeepingChangeSchema = v.object({
  years: whole,
  checkDays: whole,
  seen: v.object({
    years: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1000)),
    checkDays: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1000)),
  }),
});
