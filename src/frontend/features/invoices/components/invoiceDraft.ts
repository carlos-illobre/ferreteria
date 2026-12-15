import { formatThousands } from "@lib/format/formatThousands";
import { today } from "@domain/mocks/today";
import type { ReadInvoice } from "../api";

// The review form: what was read, editable, and whether it is already paid.
export interface InvoiceDraft {
  supplier: string;
  number: string;
  total: string;
  dueDate: string;
  isPaid: boolean;
  paidDate: string;
}

export const draftOf = (read: ReadInvoice): InvoiceDraft => ({
  supplier: read.supplier,
  number: read.number,
  total: formatThousands(read.total),
  dueDate: read.dueDate,
  isPaid: false,
  paidDate: today,
});

export const readOf = (draft: InvoiceDraft): ReadInvoice => ({
  supplier: draft.supplier,
  number: draft.number.trim(),
  total: Number(draft.total.replace(/\D/g, "")),
  dueDate: draft.dueDate,
});
