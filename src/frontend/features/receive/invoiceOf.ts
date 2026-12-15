import type { SupplierInvoice } from "@shared/invoices/types";
import type { DeliveryNote } from "@shared/receive/types";
import { today } from "@domain/mocks/today";

// The invoice read from the delivery note's photo, as Facturas receives it (RF-CO-04).
export const invoiceOf = (note: DeliveryNote, supplier: string): SupplierInvoice => {
  const invoice = note.invoice as NonNullable<DeliveryNote["invoice"]>;
  return {
    ...invoice,
    id: `${supplier}-${invoice.number}`,
    supplier,
    paidDate: null,
    deliveryNote: note.number,
    receivedDate: today,
  };
};
