// RF-RE-03, ADR-0034 §3: what the AI reads from the photo of a fixed cost's receipt. Null when the photo does
// not show it or it cannot be read. Amounts in pesos.
import * as v from "valibot";
import { isoDaySchema } from "@modules/es-ar/shared/isoDaySchema";
import { cutText } from "../reading/cutText";
import { readingLimits } from "../reading/readingLimits";

export const receiptReadingSchema = v.object({
  // What was paid («Gas · factura de noviembre»).
  name: v.nullable(cutText(readingLimits.name)),
  // The category it seems to belong to; the screen keeps it only if it is one of Administración's.
  category: v.nullable(cutText(readingLimits.name)),
  amount: v.nullable(v.number()),
  paidOn: v.nullable(isoDaySchema),
});

export type ReceiptReading = v.InferOutput<typeof receiptReadingSchema>;
