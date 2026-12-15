import { daysBetween } from "@shared/invoices/daysBetween";
import type { SupplierInvoice } from "@shared/invoices/types";

const dayMonth = (iso: string): string => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

const lateText = (days: number): string => `Vencida hace ${days} día${days > 1 ? "s" : ""}`;

const dueSoonText = (days: number, dueDate: string): string => {
  if (days === 0) return "Vence hoy";
  return days === 1 ? "Vence mañana" : `Vence el ${dayMonth(dueDate)}`;
};

// «Vencida hace 2 días», «Vence mañana», «Vence el 19/12», «Pagada el 05/12», «Pagada hoy»
// (docs/ux/maqueta invoices.html, INV[].due).
export const dueText = (invoice: SupplierInvoice, today: string): string => {
  if (invoice.paidDate !== null)
    return invoice.paidDate === today ? "Pagada hoy" : `Pagada el ${dayMonth(invoice.paidDate)}`;
  const days = daysBetween(today, invoice.dueDate);
  return days < 0 ? lateText(-days) : dueSoonText(days, invoice.dueDate);
};
