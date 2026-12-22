// What the «Actividad» list may ask (an AuditFilter), read straight from a GET query (ADR-0050 §2 and §9, RF-AU-19): the dates as
// toISOString writes them, done by, done to, type, group and outcome; every text up to 100 letters; a page of up to
// 100 entries.
import * as v from "valibot";

export const auditPageMax = 100;
export const auditTextMax = 100;

const text = v.optional(v.pipe(v.string(), v.maxLength(auditTextMax)));
// The same text Date gives back: no other shape, no day that does not exist (entries compare their at as text).
const isInstant = (value: string): boolean =>
  !Number.isNaN(Date.parse(value)) && new Date(value).toISOString() === value;
const instant = v.optional(v.pipe(v.string(), v.check(isInstant)));
const whole = (max: number) =>
  v.optional(v.pipe(v.string(), v.regex(/^\d{1,15}$/), v.transform(Number), v.minValue(1), v.maxValue(max)));

export const auditFilterSchema = v.object({
  from: instant,
  to: instant,
  doneBy: text,
  doneToKind: text,
  doneToId: text,
  type: text,
  group: text,
  outcome: v.optional(v.picklist(["done", "rejected"])),
  before: whole(Number.MAX_SAFE_INTEGER),
  limit: whole(auditPageMax),
});
