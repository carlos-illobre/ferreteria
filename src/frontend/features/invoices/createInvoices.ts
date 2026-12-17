// CU-15 RF-CO-04: the store of Facturas: the invoices, the filter and the open detail.
import { signal, type Signal } from "@preact/signals";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { invoiceState } from "@shared/invoices/invoiceState";
import type { InvoicesData, InvoiceState, SupplierInvoice } from "@shared/invoices/types";
import type { InvoiceFilter } from "./invoiceFilters";

export interface Invoices {
  data: InvoicesData;
  // Every invoice: the ones photographed here and the ones that came with the goods (Recepción, CU-13).
  all: Signal<SupplierInvoice[]>;
  filter: Signal<InvoiceFilter>;
  isAdding: Signal<boolean>;
  // The invoice whose detail is open: from a board card (with its icon) or a phone row.
  opened: Signal<{ id: string; hasIcon: boolean } | null>;
  stateOf: (invoice: SupplierInvoice) => InvoiceState;
}

export const createInvoices = (data: InvoicesData): Invoices => {
  // RF-GE-08: the photo box says how much of the month's AI cap is used.
  aiSpend.value = data.spend;
  return {
    data,
    all: signal(data.invoices),
    filter: signal<InvoiceFilter>("open"),
    isAdding: signal(false),
    opened: signal(null),
    stateOf: (invoice) => invoiceState(invoice, data.today),
  };
};
