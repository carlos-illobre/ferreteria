// CU-15
// The invoices, their filter and the open layers, for every piece of Facturas (read it with useInvoices).
import { createContext } from "preact";
import type { Invoices } from "./createInvoices";
import type { InvoicesActions } from "./invoicesActions";

export type InvoicesStore = Invoices & InvoicesActions;

export const InvoicesContext = createContext<InvoicesStore | null>(null);
