// RF-CO-04, ADR-0034 §3: what the AI reads from the photo of a supplier invoice. Each field is null when the
// photo does not show it or it cannot be read; the user checks and completes it. Amounts in pesos.
import * as v from "valibot";
import { isoDaySchema } from "@modules/es-ar/shared/isoDaySchema";

export const invoiceReadingSchema = v.object({
  supplier: v.nullable(v.string()),
  // As printed: type and number («A 0004-00018560»).
  number: v.nullable(v.string()),
  total: v.nullable(v.number()),
  dueDate: v.nullable(isoDaySchema),
});

export type InvoiceReading = v.InferOutput<typeof invoiceReadingSchema>;
