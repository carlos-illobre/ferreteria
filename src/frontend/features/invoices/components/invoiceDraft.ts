import type { ReadInvoice } from "../api";

// The review form: what was read, editable, and whether it is already paid.
export interface InvoiceDraft {
  supplier: string;
  number: string;
  // Whole pesos; null while the field is empty.
  total: number | null;
  dueDate: string;
  isPaid: boolean;
  paidDate: string;
}

export const draftOf = (read: ReadInvoice, today: string): InvoiceDraft => ({
  supplier: read.supplier,
  number: read.number,
  total: read.total,
  dueDate: read.dueDate,
  isPaid: false,
  paidDate: today,
});

export const readOf = (draft: InvoiceDraft): ReadInvoice => ({
  supplier: draft.supplier,
  number: draft.number.trim(),
  total: draft.total ?? 0,
  dueDate: draft.dueDate,
});
