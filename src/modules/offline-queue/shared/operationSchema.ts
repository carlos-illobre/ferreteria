// What an opened entry must be before the host looks at its data (ADR-0060 §5).
import * as v from "valibot";

const instant = v.pipe(v.string(), v.maxLength(30), v.isoTimestamp());

export const operationSchema = v.object({
  id: v.pipe(v.string(), v.uuid(), v.toLowerCase()),
  kind: v.pipe(v.string(), v.regex(/^[A-Za-z]{1,40}$/)),
  version: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(1000)),
  doneAt: v.object({ time: instant, isSure: v.boolean(), clock: instant }),
  data: v.unknown(),
});
