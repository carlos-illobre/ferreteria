// The contract of Facturas (CU-15, RF-CO-04, ADR-0028 §3): what the client sends, checked by the server.
import * as v from "valibot";
import { isoDaySchema } from "../dates/isoDaySchema";

const textSchema = v.pipe(v.string(), v.trim(), v.nonEmpty());

// RF-GE-07: the reading the invoice came from, ended when it is saved; isCorrected says whether the user changed
// what was read (ADR-0024). null: typed by hand.
export const readingUsedSchema = v.nullable(
  v.object({ readingId: v.pipe(v.string(), v.uuid()), isCorrected: v.boolean() }),
);

// RF-CO-04: an invoice photographed (or typed) in Facturas, to be paid by its due day or already paid on
// paidDate. Amounts in pesos; the supplier by its name, one of the list.
export const addInvoiceSchema = v.object({
  supplier: textSchema,
  number: textSchema,
  total: v.pipe(v.number(), v.gtValue(0)),
  dueDate: isoDaySchema,
  paidDate: v.nullable(isoDaySchema),
  reading: readingUsedSchema,
});

// RF-CO-04: it was paid outside the app, today.
export const markPaidSchema = v.object({ invoiceId: v.pipe(v.string(), v.nonEmpty()) });
