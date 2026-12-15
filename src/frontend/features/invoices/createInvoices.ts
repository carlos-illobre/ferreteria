import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { receivedInvoices } from "@domain/mocks/receivedInvoices";
import { today } from "@domain/mocks/today";
import { invoiceState } from "@shared/invoices/invoiceState";
import type { InvoiceState, SupplierInvoice } from "@shared/invoices/types";
import { withReceived, type InvoicesData } from "./api";
import type { InvoiceFilter } from "./invoiceFilters";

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
  return {
    data,
    own,
    all: computed(() => withReceived(own.value, receivedInvoices.value)),
    filter: signal<InvoiceFilter>("open"),
    isAdding: signal(false),
    opened: signal(null),
    stateOf: (invoice) => invoiceState(invoice, today),
  };
};
