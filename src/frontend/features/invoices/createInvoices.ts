import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { receivedInvoices } from "@domain/mocks/receivedInvoices";
import { invoiceState } from "@shared/invoices/invoiceState";
import type { InvoicesData, InvoiceState, SupplierInvoice } from "@shared/invoices/types";
import type { InvoiceFilter } from "./invoiceFilters";
import { withReceived } from "./withReceived";

export interface Invoices {
  data: InvoicesData;
  // Photographed here; the ones from Recepción live in receivedInvoices.
  own: Signal<SupplierInvoice[]>;
  all: ReadonlySignal<SupplierInvoice[]>;
  filter: Signal<InvoiceFilter>;
  isAdding: Signal<boolean>;
  // The invoice whose detail is open: from a board card (with its icon) or a phone row.
  opened: Signal<{ id: string; hasIcon: boolean } | null>;
  stateOf: (invoice: SupplierInvoice) => InvoiceState;
}

export const createInvoices = (data: InvoicesData): Invoices => {
  const own = signal(data.invoices);
  // RF-GE-08: the photo box says how much of the month's AI cap is used.
  aiSpend.value = data.spend;
  return {
    data,
    own,
    all: computed(() => withReceived(own.value, receivedInvoices.value)),
    filter: signal<InvoiceFilter>("open"),
    isAdding: signal(false),
    opened: signal(null),
    stateOf: (invoice) => invoiceState(invoice, data.today),
  };
};
