// Whether a supplier invoice is paid, open or overdue (CU-15, RF-CO-04).
import { daysBetween } from "@modules/es-ar/shared/daysBetween";
import type { InvoiceState, SupplierInvoice } from "./types";

// RF-CO-04: paid once it has a payment day; overdue when its due day has passed without one.
export const invoiceState = (invoice: SupplierInvoice, today: string): InvoiceState => {
  if (invoice.paidDate !== null) return "paid";
  return daysBetween(today, invoice.dueDate) < 0 ? "late" : "open";
};
