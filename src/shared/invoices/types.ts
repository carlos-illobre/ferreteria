// What Facturas exchanges with the backend (CU-15). Amounts in pesos; dates ISO (yyyy-mm-dd).
import type { InferOutput } from "valibot";
import type { AiSpend } from "../reading/types";
import type { addInvoiceSchema, markPaidSchema } from "./schemas";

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

// The screen Facturas: every invoice, the suppliers to choose from, today and the month's AI spending.
export interface InvoicesData {
  invoices: SupplierInvoice[];
  suppliers: string[];
  // Today (ISO): what is overdue, the day «Marcar pagada» writes and the latest payment day.
  today: string;
  // RF-GE-08: how much of the month's AI cap is used.
  spend: AiSpend;
}

export type AddInvoice = InferOutput<typeof addInvoiceSchema>;
export type MarkPaid = InferOutput<typeof markPaidSchema>;
