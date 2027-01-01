// CU-15 CU-18 RF-CO-04 RF-GE-07 RF-GE-08 RF-GE-09, ADR-0034 §9: the window of an invoice: its photo, seen while it is read, and the form it fills, or
// that is filled by hand.
import { signal, type Signal } from "@preact/signals";
import { formReading, type FormReading } from "@domain/LiveReading/formReading";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { discardReading, readInvoice, type ReadInvoice } from "./api";
import { blankDraft, filledDraft, type InvoiceDraft } from "./components/invoiceDraft";

export interface InvoiceForm {
  reading: FormReading<Blob, ReadInvoice>;
  // null: only the photo so far.
  draft: Signal<InvoiceDraft | null>;
  // «Dejar de leer»: the form, to fill it by hand, or to go on reading.
  stop: () => void;
  // «Cargar a mano», without the photo that could not be read.
  manual: () => void;
  // Another photo in place of what was read.
  again: () => void;
  // Closed: what was not saved is discarded.
  end: (isSaved?: boolean) => void;
}

export const createInvoiceForm = (today: string): InvoiceForm => {
  // RF-GE-08: with the month's AI cap used up, it opens on the form, to fill by hand.
  const first = (): InvoiceDraft | null => (aiSpend.value === "over" ? blankDraft(today) : null);
  const draft = signal(first());
  const begun = (): InvoiceDraft => draft.value ?? blankDraft(today);
  const reading = formReading<Blob, ReadInvoice>({
    read: readInvoice,
    discard: discardReading,
    onRead: (read) => (draft.value = filledDraft(begun(), read, today)),
  });
  const leaveTo = (next: InvoiceDraft | null, isSaved = false): void => {
    reading.leave(isSaved);
    draft.value = next;
  };
  return {
    ...{ reading, draft },
    stop: () => {
      reading.stop();
      draft.value = begun();
    },
    manual: () => leaveTo(blankDraft(today)),
    again: () => leaveTo(null),
    end: (isSaved) => leaveTo(first(), isSaved),
  };
};
