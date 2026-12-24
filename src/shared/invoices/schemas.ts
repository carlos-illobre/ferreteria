// The contract of Facturas (CU-15, RF-CO-04, ADR-0028 §3): what the client sends, checked by the server.
import * as v from "valibot";
import { textLimits } from "../bounds/textLimits";
import { boundedText } from "../bounds/boundedText";
import { idSchema } from "../bounds/idSchema";
import { isoDaySchema } from "@modules/es-ar/shared/isoDaySchema";
import { readingUsedSchema } from "../reading/readingUsedSchema";

const textSchema = boundedText(200);
const numberSchema = boundedText(textLimits.invoiceNumber);

// RF-CO-04: an invoice photographed (or typed) in Facturas, to be paid by its due day or already paid on
// paidDate. Amounts in pesos; the supplier by its name, one of the list.
export const addInvoiceSchema = v.object({
  supplier: textSchema,
  number: numberSchema,
  total: v.pipe(v.number(), v.gtValue(0), v.maxValue(1e9)),
  dueDate: isoDaySchema,
  paidDate: v.nullable(isoDaySchema),
  reading: readingUsedSchema,
});

// RF-CO-04: it was paid outside the app, today.
export const markPaidSchema = v.object({ invoiceId: v.pipe(idSchema, v.nonEmpty()) });
