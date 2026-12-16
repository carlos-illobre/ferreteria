// The mock backend (ADR-0046): api.ts re-exports it until its slice connects it, with these same exports.
import { keptMock } from "@lib/dev/keptMock";
import { mockDelay } from "@lib/dev/mockDelay";
import { suppliers } from "@domain/mocks/suppliers";
import { today } from "@domain/mocks/today";
import type { SupplierInvoice } from "@shared/invoices/types";
import { photographedInvoice, supplierInvoices } from "./supplierInvoices";

export interface InvoicesData {
  invoices: SupplierInvoice[];
  suppliers: string[];
  // Today (ISO): what is overdue, the day «Marcar pagada» writes and the latest payment day.
  today: string;
}

export type ReadInvoice = Pick<SupplierInvoice, "supplier" | "number" | "total" | "dueDate">;

// Mock data until the backend exists, kept while the app is open.
const kept = keptMock(() => supplierInvoices);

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

// Reading the photo takes a moment (ADR-0034); the mock always reads the same IXNOVA invoice.
export const readInvoice = async (): Promise<ReadInvoice> => mockDelay(READING_MS, photographedInvoice);

export const saveInvoices = async (invoices: SupplierInvoice[]): Promise<void> => {
  kept.set(invoices);
};
