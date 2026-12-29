// A sale as the device keeps it and sends it later (ADR-0060 §2, §5): what a charge sends, and what was charged, with the
// surcharge it was charged with (negative: a discount, RF-PR-11). isOffline: there was no internet.
import * as v from "valibot";
import { amountSchema, chargeSaleSchema } from "./schemas";

export const offlineSaleSchema = v.object({
  ...v.omit(chargeSaleSchema, ["approval"]).entries,
  surcharge: v.pipe(v.number(), v.minValue(-100), v.maxValue(10_000)),
  total: amountSchema,
  isOffline: v.boolean(),
});
