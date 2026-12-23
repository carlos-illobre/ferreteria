// CU-15
// «Vencida hace 2 días», «Vence mañana», «Vence el 19/12», «Pagada el 05/12», «Pagada hoy».
import { countText } from "@modules/es-ar/shared/countText";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { daysBetween } from "@modules/es-ar/shared/daysBetween";
import type { SupplierInvoice } from "@shared/invoices/types";

const dueSoonText = (days: number, dueDate: string): string => {
  if (days === 0) return "Vence hoy";
  return days === 1 ? "Vence mañana" : `Vence el ${dayMonth(dueDate)}`;
};

export const dueText = (invoice: SupplierInvoice, today: string): string => {
  if (invoice.paidDate !== null)
    return invoice.paidDate === today ? "Pagada hoy" : `Pagada el ${dayMonth(invoice.paidDate)}`;
  const days = daysBetween(today, invoice.dueDate);
  return days < 0 ? `Vencida hace ${countText(-days, "día")}` : dueSoonText(days, invoice.dueDate);
};
