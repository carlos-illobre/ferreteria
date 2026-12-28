// The body of a sending: one entry (ADR-0060 §4). The host's own cap on a request's size is the real limit.
import * as v from "valibot";

export const sealedEntrySchema = v.object({
  keyId: v.pipe(v.string(), v.regex(/^[A-Za-z0-9-]{1,64}$/)),
  position: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(1e9)),
  // 12 bytes.
  iv: v.pipe(v.string(), v.regex(/^[A-Za-z0-9_-]{16}$/)),
  sealed: v.pipe(v.string(), v.maxLength(95_000), v.regex(/^[A-Za-z0-9_-]+$/)),
});
