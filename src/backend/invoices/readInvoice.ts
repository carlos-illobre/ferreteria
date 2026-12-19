// CU-18 RF-CO-04, ADR-0034: the photo of a supplier invoice, read. The supplier read is given as the one of the
// list it names (app/supplierNamed); null when it names none, so the user picks it. Not read (RF-GE-10): as it is.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { supplierNamed } from "@backend/app/supplierNamed";
import { readPhoto } from "@backend/reading/readPhoto";
import type { InvoiceReading } from "@shared/invoices/invoiceReadingSchema";
import type { PhotoReading } from "@shared/reading/types";

export const readInvoice = async (c: Context<AppEnv>): Promise<PhotoReading<InvoiceReading>> => {
  const reading = await readPhoto(c, "invoice");
  if (!reading.document) return reading;
  const known = await supplierNamed(c.var.db, reading.document.supplier);
  return { ...reading, document: { ...reading.document, supplier: known?.name ?? null } };
};
