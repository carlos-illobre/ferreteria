// RF-VE-05, ADR-0034 §3: what the AI reads from the photo of a notebook page of paper sales, before its lines
// are linked to the catalog and the customers. Null when it cannot be read («?»). Amounts in pesos.
import * as v from "valibot";
import { isoDaySchema } from "@modules/es-ar/shared/isoDaySchema";
import { cutLines } from "../reading/cutLines";
import { cutText } from "../reading/cutText";
import { readingLimits } from "../reading/readingLimits";
import type { PaymentMethodId } from "../sell/types";

const paymentMethods = ["cash", "mp", "transfer", "debit", "credit", "account"] satisfies PaymentMethodId[];

const lineSchema = v.object({
  // The line as it was written.
  written: cutText(readingLimits.written),
  // The product's name as it was written, to find it in the catalog.
  product: v.nullable(cutText(readingLimits.name)),
  quantity: v.nullable(v.number()),
  // The unit price written on paper (RF-VE-05 keeps it).
  price: v.nullable(v.number()),
  paymentMethod: v.nullable(v.picklist(paymentMethods)),
  // The customer's name as written, for a sale on account.
  customer: v.nullable(cutText(readingLimits.name)),
});

export const notebookReadingSchema = v.object({
  // The day written at the top of the page.
  day: v.nullable(isoDaySchema),
  lines: cutLines(lineSchema),
});

export type NotebookReading = v.InferOutput<typeof notebookReadingSchema>;
