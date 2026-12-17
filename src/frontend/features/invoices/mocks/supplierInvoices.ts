// CU-15
// The supplier invoices so far (today is 2026-12-11): four to pay, one of them overdue, and two paid.
import type { SupplierInvoice } from "@shared/invoices/types";

const invoice = (
  [supplier, number, total]: [string, string, number],
  dates: { due: string; paid?: string },
): SupplierInvoice => ({
  id: `${supplier}-${number}`,
  supplier,
  number,
  total,
  dueDate: dates.due,
  paidDate: dates.paid ?? null,
  deliveryNote: null,
  receivedDate: null,
});

export const supplierInvoices: SupplierInvoice[] = [
  invoice(["ERPA", "A 0004-00018342", 1284500], { due: "2026-12-09" }),
  invoice(["IXNOVA", "A 0012-00093117", 642300], { due: "2026-12-12" }),
  invoice(["3GE", "A 0002-00045501", 918750], { due: "2026-12-19" }),
  invoice(["ERPA", "A 0004-00018560", 356200], { due: "2026-12-26" }),
  invoice(["3GE", "A 0002-00044987", 774000], { due: "2026-12-05", paid: "2026-12-05" }),
  invoice(["IXNOVA", "A 0012-00092870", 512600], { due: "2026-12-02", paid: "2026-12-02" }),
];

// What the photo of a new invoice says: IXNOVA's, due 02/01/2027.
export const photographedInvoice = {
  supplier: "IXNOVA",
  number: "A 0012-00093402",
  total: 487320,
  dueDate: "2027-01-02",
};
