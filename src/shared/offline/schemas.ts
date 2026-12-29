// The contract of what is done without internet (ADR-0060 §3, §4): one entry per sending is the offline-queue module's
// sealedEntrySchema; here, the keys of earlier sign-ins the device has nothing left of.
import * as v from "valibot";
import { idSchema } from "../bounds/idSchema";

// RF-SC-36: how many the person takes out of the device, which could not be read.
export const discardSchema = v.object({
  count: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(1000)),
});

export const closeKeysSchema = v.object({
  keyIds: v.pipe(v.array(idSchema), v.minLength(1), v.maxLength(100)),
});
