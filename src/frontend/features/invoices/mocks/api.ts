// The mock backend (ADR-0046): what api.ts exports, in memory, for mocks mode (pnpm dev, previews, visual and store
// tests).
import { keptMock } from "@lib/dev/keptMock";
import { mockDelay } from "@lib/dev/mockDelay";
import type { ReadingStage } from "@shared/reading/types";
import type { CameraSample } from "@domain/CameraSample/CameraSample";
import { isDeviceCamera } from "@domain/CameraSample/mocks/isDeviceCamera";
import { receivedInvoices } from "@domain/mocks/receivedInvoices";
import { suppliers } from "@domain/mocks/suppliers";
import { today } from "@domain/mocks/today";
import type { InvoiceReading } from "@shared/invoices/invoiceReadingSchema";
import type { AddInvoice, InvoicesData, SupplierInvoice } from "@shared/invoices/types";
import { replaceById } from "@shared/arrays/replaceById";
import { invoicePaper } from "./invoicePaper";
import { photographedInvoice, supplierInvoices } from "./supplierInvoices";

export type { InvoicesData };

export type ReadInvoice = InvoiceReading & { readingId: string | null };

// Kept while the app is open.
const kept = keptMock(() => supplierInvoices);

// The ones that came with the goods (Recepción, CU-13) first, as the server lists the newest first.
export const getInvoicesData = async (): Promise<InvoicesData> => ({
  invoices: [...receivedInvoices.value, ...kept.get()],
  suppliers,
  today,
  spend: "ok",
});

// The simulated camera frames IXNOVA's paper invoice; `?camara=real` uses the device's.
export const invoiceCameraSample = (): CameraSample | null =>
  isDeviceCamera() ? null : { scene: invoicePaper(photographedInvoice), photo: "", code: "" };

const READING_MS = 1100;

// Reading the photo takes a moment (ADR-0034); the mock always reads the same IXNOVA invoice.
export const readInvoice: (
  photo: Blob,
  onStage: (stage: ReadingStage<never>) => void,
) => Promise<ReadInvoice> = async (_, onStage) => {
  onStage({ stage: "looking" });
  return mockDelay(READING_MS, { ...photographedInvoice, readingId: null });
};

export const discardReading: (readingId: string) => Promise<void> = async () => undefined;

let nextId = 1;

export const addInvoice: (invoice: AddInvoice, key: string) => Promise<SupplierInvoice> = async (invoice) => {
  const { supplier, number, total, dueDate, paidDate } = invoice;
  const saved = { id: `saved-${nextId++}`, supplier, number, total, dueDate, paidDate };
  const added = { ...saved, deliveryNote: null, receivedDate: null };
  kept.set([added, ...kept.get()]);
  return added;
};

export const markInvoicePaid: (invoiceId: string, key: string) => Promise<unknown> = async (invoiceId) => {
  kept.set(replaceById(kept.get(), invoiceId, { paidDate: today }));
  receivedInvoices.value = replaceById(receivedInvoices.value, invoiceId, { paidDate: today });
  return {};
};
