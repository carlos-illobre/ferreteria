// What Facturas exchanges with the backend (CU-15). Amounts in pesos; dates ISO (yyyy-mm-dd).

// RF-CO-04: a supplier invoice to be paid. Recepción hands it to Facturas when it came with the goods.
export interface SupplierInvoice {
  id: string;
  supplier: string;
  // As printed: type and number («A 0004-00018560»).
  number: string;
  total: number;
  dueDate: string;
  // null while it is unpaid.
  paidDate: string | null;
  // The delivery note it came with and the day it was received; null when photographed in Facturas.
  deliveryNote: string | null;
  receivedDate: string | null;
}

// RF-CO-04: overdue, to be paid or paid (the board's columns).
export type InvoiceState = "late" | "open" | "paid";
