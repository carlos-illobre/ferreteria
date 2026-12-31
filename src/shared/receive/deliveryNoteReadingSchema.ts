// RF-CO-02, ADR-0034 §3: what the AI reads from the photo of a delivery note, before it is linked to the
// catalog (ADR-0034 §4). Null when the photo does not show it or it cannot be read. Amounts in pesos.
import * as v from "valibot";
import { isoDaySchema } from "@modules/es-ar/shared/isoDaySchema";
import { cutLines } from "../reading/cutLines";
import { cutText } from "../reading/cutText";
import { readingLimits } from "../reading/readingLimits";
import { invoiceReadingSchema } from "../invoices/invoiceReadingSchema";

const lineSchema = v.object({
  // The supplier's code of the product, when the line has one.
  code: v.nullable(cutText(readingLimits.code)),
  // The line as printed.
  text: cutText(readingLimits.lineText),
  quantity: v.nullable(v.number()),
  // The unit price as printed.
  price: v.nullable(v.number()),
});

export const deliveryNoteReadingSchema = v.object({
  supplier: v.nullable(cutText(readingLimits.name)),
  number: v.nullable(cutText(readingLimits.deliveryNote)),
  date: v.nullable(isoDaySchema),
  lines: cutLines(lineSchema),
  // The invoice on the same photo, when it came with the goods.
  invoice: v.nullable(v.omit(invoiceReadingSchema, ["supplier"])),
});

export type DeliveryNoteReading = v.InferOutput<typeof deliveryNoteReadingSchema>;
