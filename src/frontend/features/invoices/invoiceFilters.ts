// CU-15 RF-CO-04: the filters of Facturas.
import type { InvoiceState } from "@shared/invoices/types";

// «Para pagar» holds the overdue ones too; «Vencidas» and «Pagadas» are their own state.
export type InvoiceFilter = InvoiceState;

export const invoiceFilters: { value: InvoiceFilter; label: string }[] = [
  { value: "open", label: "Para pagar" },
  { value: "late", label: "Vencidas" },
  { value: "paid", label: "Pagadas" },
];

export const isInFilter = (filter: InvoiceFilter, state: InvoiceState): boolean =>
  filter === "open" ? state !== "paid" : state === filter;
