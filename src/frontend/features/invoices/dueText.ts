import { countText } from "@lib/format/countText";
import { dayMonth } from "@shared/dates/dayMonth";
import { daysBetween } from "@shared/dates/daysBetween";
import type { SupplierInvoice } from "@shared/invoices/types";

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
  return days < 0 ? `Vencida hace ${countText(-days, "día")}` : dueSoonText(days, invoice.dueDate);
};
