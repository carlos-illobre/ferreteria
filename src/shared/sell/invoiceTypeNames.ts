// RF-VE-03: how the screens name each kind of invoice («Factura A»), also Actividad (S4 UI-18).
import type { InvoiceType } from "./types";

export const invoiceTypeNames: Record<InvoiceType, string> = { A: "Factura A", B: "Factura B" };
