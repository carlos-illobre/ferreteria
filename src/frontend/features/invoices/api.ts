import { devCase } from "@lib/dev/devCase";
import { keptMock } from "@lib/dev/keptMock";
import { mockDelay } from "@lib/dev/mockDelay";
import { suppliers } from "@domain/mocks/suppliers";
import { today } from "@domain/mocks/today";
import type { SupplierInvoice } from "@shared/invoices/types";
import { moreSupplierInvoices, photographedInvoice, supplierInvoices } from "./mocks/supplierInvoices";

export interface InvoicesData {
  invoices: SupplierInvoice[];
  suppliers: string[];
  // Today (ISO): what is overdue, the day «Marcar pagada» writes and the latest payment day.
  today: string;
}

export type ReadInvoice = Pick<SupplierInvoice, "supplier" | "number" | "total" | "dueDate">;

// «Con varias vencidas»: IXNOVA's and 3GE's due days have passed too.
const LATE_DUE: Record<string, string> = {
  "IXNOVA-A 0012-00093117": "2026-12-10",
  "3GE-A 0002-00045501": "2026-12-07",
};

// ?case= (development only): the mockup's «Con muchas facturas», «Nada para pagar», «Con varias vencidas».
const forCase = (all: SupplierInvoice[]): SupplierInvoice[] => {
  const asked = devCase();
  if (asked === "many") return [...all, ...moreSupplierInvoices];
  if (asked === "empty") return all.filter(({ paidDate }) => paidDate !== null);
  if (asked !== "late") return all;
  return all.map((each) => ({ ...each, dueDate: LATE_DUE[each.id] ?? each.dueDate }));
};

// Mock data until the backend exists, kept while the app is open.
const kept = keptMock(() => forCase(supplierInvoices));

export const getInvoicesData = async (): Promise<InvoicesData> => ({
  invoices: kept.get(),
  suppliers,
  today,
});

// The ones that came with the goods (Recepción, CU-13) join the rest; the same invoice only once.
export const withReceived = (own: SupplierInvoice[], received: SupplierInvoice[]): SupplierInvoice[] => [
  ...received,
  ...own.filter(({ id }) => !received.some((each) => each.id === id)),
];

const READING_MS = 1100;

// Reading the photo takes a moment (ADR-0004); the mock always reads the same IXNOVA invoice.
export const readInvoice = async (): Promise<ReadInvoice> => mockDelay(READING_MS, photographedInvoice);

export const saveInvoices = async (invoices: SupplierInvoice[]): Promise<void> => {
  kept.set(invoices);
};
