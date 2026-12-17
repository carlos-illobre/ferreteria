// ADR-0034 §3: the schema of each kind of document; the reader's answer is checked against it.
import type * as v from "valibot";
import { receiptReadingSchema } from "@shared/expenses/receiptReadingSchema";
import { invoiceReadingSchema } from "@shared/invoices/invoiceReadingSchema";
import type { DocumentKind } from "@shared/reading/types";
import { deliveryNoteReadingSchema } from "@shared/receive/deliveryNoteReadingSchema";
import { notebookReadingSchema } from "@shared/sales/notebookReadingSchema";

export const documentSchemas = {
  deliveryNote: deliveryNoteReadingSchema,
  invoice: invoiceReadingSchema,
  notebook: notebookReadingSchema,
  receipt: receiptReadingSchema,
} satisfies Record<DocumentKind, v.GenericSchema>;

export type DocumentOf<K extends DocumentKind> = v.InferOutput<(typeof documentSchemas)[K]>;
