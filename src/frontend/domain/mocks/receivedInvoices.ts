// CU-13 → CU-15, mocks mode: the invoices that came with the goods, newest first, as the server keeps them.
// Recepción's mock adds one when it saves a delivery note; Facturas' mock lists them to be paid. They live only
// during the visit.
import { signal } from "@preact/signals";
import type { SupplierInvoice } from "@shared/invoices/types";

export const receivedInvoices = signal<SupplierInvoice[]>([]);
