import { saveWithUndo, showToast } from "@lib/ui/index";
import { receivedInvoices } from "@domain/mocks/receivedInvoices";
import { replaceById } from "@shared/arrays/replaceById";
import type { SupplierInvoice } from "@shared/invoices/types";
import { saveInvoices, type ReadInvoice } from "./api";
import type { Invoices } from "./createInvoices";

export interface InvoicesActions {
  // RF-CO-04: it only records that it was paid outside the app; «Deshacer» takes it back.
  markPaid: (id: string) => void;
  // The photographed invoice, to be paid (paidDate null) or already paid on that day.
  add: (read: ReadInvoice, paidDate: string | null) => void;
}

const setPaid = (invoices: Invoices, id: string, paidDate: string | null): void => {
  if (receivedInvoices.value.some((each) => each.id === id))
    receivedInvoices.value = replaceById(receivedInvoices.value, id, { paidDate });
  else invoices.own.value = replaceById(invoices.own.value, id, { paidDate });
  void saveInvoices(invoices.own.value);
};

const setOwn = (invoices: Invoices, own: SupplierInvoice[]): void => {
  invoices.own.value = own;
  void saveInvoices(own);
};

export const invoicesActions = (invoices: Invoices): InvoicesActions => ({
  markPaid: (id) => {
    const invoice = invoices.all.value.find((each) => each.id === id);
    if (!invoice) return;
    saveWithUndo({
      save: (paidDate: string | null) => setPaid(invoices, id, paidDate),
      before: null,
      after: invoices.data.today,
      text: `Factura de ${invoice.supplier} marcada pagada`,
      isOk: true,
    });
  },
  add: (read, paidDate) => {
    const invoice: SupplierInvoice = {
      ...read,
      id: `${read.supplier}-${read.number}-${Date.now()}`,
      paidDate,
      deliveryNote: null,
      receivedDate: null,
    };
    setOwn(invoices, [invoice, ...invoices.own.value]);
    invoices.filter.value = paidDate ? "paid" : "open";
    showToast({
      text: paidDate
        ? `Se guardó la factura pagada de ${read.supplier}`
        : `Se guardó la factura de ${read.supplier}: queda para pagar`,
      isOk: true,
      onUndo: () =>
        setOwn(
          invoices,
          invoices.own.value.filter(({ id }) => id !== invoice.id),
        ),
    });
  },
});
