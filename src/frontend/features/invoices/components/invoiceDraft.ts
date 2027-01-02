// CU-15 RF-CO-04: the invoice being reviewed after its photo is read.
import type { FormProblem } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import type { AddInvoice } from "@shared/invoices/types";
import type { ReadInvoice } from "../api";

// The review form: what was read, editable, and whether it is already paid.
export interface InvoiceDraft {
  // "" while it is not picked (the photo did not name a supplier of the list).
  supplier: string;
  number: string;
  // Whole pesos; null while the field is empty.
  total: number | null;
  dueDate: string;
  isPaid: boolean;
  paidDate: string;
}

// What the photo says; what it could not read stays empty (the due day, today) for the user to fill.
export const draftOf = (read: ReadInvoice, today: string): InvoiceDraft => ({
  supplier: read.supplier ?? "",
  number: read.number ?? "",
  total: read.total,
  dueDate: read.dueDate ?? today,
  isPaid: false,
  paidDate: today,
});

const isSameAsRead = (draft: InvoiceDraft, read: InvoiceDraft): boolean =>
  draft.supplier === read.supplier &&
  draft.number.trim() === read.number.trim() &&
  draft.total === read.total &&
  draft.dueDate === read.dueDate;

// What is saved; with the reading it came from (RF-GE-07) and whether the user corrected it (ADR-0024).
export const invoiceOf = (draft: InvoiceDraft, read: ReadInvoice | null, today: string): AddInvoice => ({
  supplier: draft.supplier,
  number: draft.number.trim(),
  total: draft.total ?? 0,
  dueDate: draft.dueDate,
  paidDate: draft.isPaid ? draft.paidDate : null,
  reading: read?.readingId
    ? { readingId: read.readingId, isCorrected: !isSameAsRead(draft, draftOf(read, today)) }
    : null,
});

// «Cargar a mano» (RF-GE-08, RF-GE-09): the same form, empty.
export const blankDraft = (today: string): InvoiceDraft => ({
  supplier: "",
  number: "",
  total: null,
  dueDate: today,
  isPaid: false,
  paidDate: today,
});

// Read with the form already open: what the person typed or picked stays, and the rest is what the photo says (RF-GE-09).
export const filledDraft = (draft: InvoiceDraft, read: ReadInvoice, today: string): InvoiceDraft => {
  const [blank, said] = [blankDraft(today), draftOf(read, today)];
  const isTyped = (field: "supplier" | "number" | "total" | "dueDate"): boolean =>
    draft[field] !== blank[field];
  return {
    ...draft,
    supplier: isTyped("supplier") ? draft.supplier : said.supplier,
    number: isTyped("number") ? draft.number : said.number,
    total: isTyped("total") ? draft.total : said.total,
    dueDate: isTyped("dueDate") ? draft.dueDate : said.dueDate,
  };
};

// RF-GE-14: saved with its supplier, number and total (by hand they are typed).
export const invoiceIds = { supplier: "invoice-supplier", number: "invoice-number", total: "invoice-total" };

export const draftProblems = (draft: InvoiceDraft): FormProblem[] => [
  ...(draft.supplier ? [] : [{ id: invoiceIds.supplier, name: "el proveedor" }]),
  ...(draft.number.trim() ? [] : [{ id: invoiceIds.number, name: "el número" }]),
  ...((draft.total ?? 0) > 0 ? [] : [{ id: invoiceIds.total, name: "el total" }]),
];
