// The totals Facturas shows: to pay, overdue, paid this month, by supplier (CU-15).
import { sumBy } from "../arrays/sumBy";
import { invoiceState } from "./invoiceState";
import type { SupplierInvoice } from "./types";

export interface SupplierOwed {
  supplier: string;
  count: number;
  total: number;
}

export interface InvoiceSummary {
  // Everything unpaid, the overdue part of it, and what was paid in today's month.
  toPay: number;
  late: number;
  lateCount: number;
  paidThisMonth: number;
  // What is owed to each supplier, in the order the invoices come.
  owed: SupplierOwed[];
}

const sum = (invoices: SupplierInvoice[]): number => sumBy(invoices, (each) => each.total);

const owedBySupplier = (unpaid: SupplierInvoice[]): SupplierOwed[] => {
  const owed = new Map<string, SupplierOwed>();
  unpaid.forEach(({ supplier, total }) => {
    const line = owed.get(supplier) ?? { supplier, count: 0, total: 0 };
    owed.set(supplier, { supplier, count: line.count + 1, total: line.total + total });
  });
  return [...owed.values()];
};

// RF-CO-04, P-13b: to pay, overdue and paid this month; what is owed to each supplier.
export const invoiceSummary = (invoices: SupplierInvoice[], today: string): InvoiceSummary => {
  const unpaid = invoices.filter(({ paidDate }) => paidDate === null);
  const late = unpaid.filter((each) => invoiceState(each, today) === "late");
  const month = today.slice(0, 7);
  return {
    toPay: sum(unpaid),
    late: sum(late),
    lateCount: late.length,
    paidThisMonth: sum(invoices.filter(({ paidDate }) => paidDate?.startsWith(month))),
    owed: owedBySupplier(unpaid),
  };
};
