import { signal } from "@preact/signals";
import type { SupplierInvoice } from "@shared/invoices/types";

// CU-13 → CU-15: the invoices that came with the goods, newest first. Recepción adds one when it
// confirms a delivery note (and takes it back with «Deshacer»); Facturas lists them to be paid.
// Until the backend exists they live only during the visit.
export const receivedInvoices = signal<SupplierInvoice[]>([]);
