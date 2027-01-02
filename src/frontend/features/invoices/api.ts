// CU-15 RF-CO-04 CU-18: Facturas against the backend (ADR-0028); mocks/api.ts has the same exports.
import { http } from "@lib/http/http";
import type { CameraSample } from "@domain/CameraSample/CameraSample";
import { type OnStage, readPhoto } from "@domain/ReceiptUpload/readPhoto";
import type { InvoiceReading } from "@shared/invoices/invoiceReadingSchema";
import type { AddInvoice, InvoicesData, SupplierInvoice } from "@shared/invoices/types";

export { discardReading } from "@domain/ReceiptUpload/discardReading";

export type { InvoicesData };

// What the photo says, each field null when it could not be read, and the reading to confirm or discard.
export type ReadInvoice = InvoiceReading & { readingId: string | null };

export const getInvoicesData = (): Promise<InvoicesData> => http.get("/api/invoices/invoices");

// ADR-0035: the device's camera; mocks mode simulates one pointed at an invoice.
export const invoiceCameraSample = (): CameraSample | null => null;

// ADR-0034: the photo shrunk and read; the supplier comes as the one of the list it names, or null. Not read (no AI
// chosen, RF-GE-10): every field empty, to type them. How it goes, to onStage (ADR-0034 §9).
export const readInvoice = async (photo: Blob, onStage: OnStage<never>): Promise<ReadInvoice> => {
  const { readingId, document } = await readPhoto<InvoiceReading, never>(
    "/api/invoices/read",
    photo,
    onStage,
  );
  return { ...(document ?? { supplier: null, number: null, total: null, dueDate: null }), readingId };
};

export const addInvoice = (invoice: AddInvoice, key: string): Promise<SupplierInvoice> =>
  http.post("/api/invoices/add", invoice, key);

export const markInvoicePaid = (invoiceId: string, key: string): Promise<unknown> =>
  http.post("/api/invoices/markPaid", { invoiceId }, key);
