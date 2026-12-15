import type { SupplierInvoice } from "@shared/invoices/types";
import type { DeliveryNote } from "@shared/receive/types";

// The invoice read from the delivery note's photo, as Facturas receives it on `today` (RF-CO-04).
export const invoiceOf = (note: DeliveryNote, supplier: string, today: string): SupplierInvoice => {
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
